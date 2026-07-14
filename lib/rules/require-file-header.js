'use strict';

/**
 * ESLint 规则：require-file-header
 *
 * 强制 .vue / .ts / .js / .tsx / .jsx 文件顶部包含结构化 AI 上下文头注释。
 *
 * 校验流程（Program 节点，单次遍历）：
 * 1. extractHeader — 提取文件顶部的 HTML 或块注释
 * 2. 无头注释 → missingHeader（--fix 按框架/扩展名插入带内联提示的模板）
 * 3. 无 @type 或 @type 含 | 占位符 → missingType
 * 4. @type 不在 validTypes → invalidType
 * 5. 含 @deprecated → deprecatedFile 警告（不阻断后续字段校验）
 * 6. 缺必填字段 → 每条 missingField 单独上报（首条带 --fix 一次性补全）
 * 7. 必填字段值仍含 | → unfilledField（占位未填写）
 *
 * 配置项：framework、typeFieldMap、templates、validTypes、ignoreIfNoType、fieldHints
 */

const path = require('path');
const { getFilename, getSourceCode } = require('../utils/eslint-context');

// ─────────────────────────────────────────────
// 各框架的 @type 必填字段映射
// ─────────────────────────────────────────────

const VUE_TYPE_FIELD_MAP = {
    page:       ['@description', '@platform', '@route', '@state', '@async', '@sideEffect'],
    component:  ['@description', '@platform', '@scope', '@state', '@props', '@emits', '@sideEffect'],
    composable: ['@description', '@state', '@async', '@sideEffect'],
    api:        ['@description', '@async', '@sideEffect'],
    util:       ['@description'],
    store:      ['@description', '@state'],
};

const REACT_TYPE_FIELD_MAP = {
    page:      ['@description', '@platform', '@route', '@state', '@async', '@sideEffect'],
    component: ['@description', '@platform', '@scope', '@state', '@props', '@emits', '@sideEffect'],
    hook:      ['@description', '@state', '@async', '@sideEffect'],
    api:       ['@description', '@async', '@sideEffect'],
    util:      ['@description'],
    store:     ['@description', '@state'],
};

// Universal：合并 Vue + React 全部类型，适合单仓库同时包含两种框架代码
const UNIVERSAL_TYPE_FIELD_MAP = Object.assign({}, VUE_TYPE_FIELD_MAP, REACT_TYPE_FIELD_MAP);

const FRAMEWORK_TYPE_FIELD_MAP = {
    vue:       VUE_TYPE_FIELD_MAP,
    react:     REACT_TYPE_FIELD_MAP,
    universal: UNIVERSAL_TYPE_FIELD_MAP,
};

// ─────────────────────────────────────────────
// 各框架的 --fix 注释模板
// ─────────────────────────────────────────────

// Vue：page/component 使用 HTML 注释（.vue 文件），其余使用单星号块注释
// Inline hints are written after the colon so AI can fill values without extra context.
const VUE_TEMPLATES = {
    page: [
        '<!--',
        '  @type: page',
        '  @description: [one-line summary of this page\'s purpose]',
        '  @platform: [wap | pc | miniapp | all — target runtime platform]',
        '  @route: [route path, e.g. /user/profile or /article/:id]',
        '  @state: [store names this page reads/writes, e.g. userStore — or "none"]',
        '  @async: [key async function names — or true/false]',
        '  @sideEffect: [side effects: localStorage | cookie | analytics | none]',
        '-->',
        '',
    ].join('\n'),
    component: [
        '<!--',
        '  @type: component',
        '  @description: [one-line summary of this component\'s purpose]',
        '  @platform: [wap | pc | miniapp | all — target runtime platform]',
        '  @scope: [internal — local only | shared — cross-module | global — project-wide]',
        '  @state: [store names this component depends on — or "props-only" / "none"]',
        '  @props: [key prop names, e.g. title, visible — or "none"]',
        '  @emits: [event names, e.g. update:modelValue, click — or "none"]',
        '  @sideEffect: [side effects: localStorage | cookie | analytics | none]',
        '-->',
        '',
    ].join('\n'),
    composable: [
        '/*',
        ' * @type: composable',
        ' * @description: [one-line summary of what this composable encapsulates]',
        ' * @state: [store names this composable reads/writes — or "none"]',
        ' * @async: [key async function names — or true/false]',
        ' * @sideEffect: [side effects: localStorage | cookie | analytics | none]',
        ' */',
        '',
    ].join('\n'),
    api: [
        '/*',
        ' * @type: api',
        ' * @description: [one-line summary of what API endpoints this file wraps]',
        ' * @async: true',
        ' * @sideEffect: [side effects: cache | analytics | none]',
        ' */',
        '',
    ].join('\n'),
    util: [
        '/*',
        ' * @type: util',
        ' * @description: [one-line summary of the utility functions in this file]',
        ' */',
        '',
    ].join('\n'),
    store: [
        '/*',
        ' * @type: store',
        ' * @description: [one-line summary of what state this module manages]',
        ' * @state: [brief description of the core state shape or key properties]',
        ' */',
        '',
    ].join('\n'),
};

// React：page/component/hook 使用单星号块注释（.tsx/.jsx/.ts 文件）
const REACT_TEMPLATES = {
    page: [
        '/*',
        ' * @type: page',
        ' * @description: [one-line summary of this page\'s purpose]',
        ' * @platform: [web | mobile | all — target runtime platform]',
        ' * @route: [route path, e.g. /user/profile or /article/:id]',
        ' * @state: [store/hook names this page depends on — or "none"]',
        ' * @async: [key async function names — or true/false]',
        ' * @sideEffect: [side effects: localStorage | cookie | analytics | none]',
        ' */',
        '',
    ].join('\n'),
    component: [
        '/*',
        ' * @type: component',
        ' * @description: [one-line summary of this component\'s purpose]',
        ' * @platform: [web | mobile | all — target runtime platform]',
        ' * @scope: [internal — local only | shared — cross-module | global — project-wide]',
        ' * @state: [store/hook names this component depends on — or "props-only" / "none"]',
        ' * @props: [key prop names, e.g. title, visible — or "none"]',
        ' * @emits: [callback/event props, e.g. onClick, onChange — or "none"]',
        ' * @sideEffect: [side effects: localStorage | cookie | analytics | none]',
        ' */',
        '',
    ].join('\n'),
    hook: [
        '/*',
        ' * @type: hook',
        ' * @description: [one-line summary of what this hook encapsulates]',
        ' * @state: [store names this hook reads/writes — or "none"]',
        ' * @async: [key async function names — or true/false]',
        ' * @sideEffect: [side effects: localStorage | cookie | analytics | none]',
        ' */',
        '',
    ].join('\n'),
    api:   VUE_TEMPLATES.api,
    util:  VUE_TEMPLATES.util,
    store: VUE_TEMPLATES.store,
};

// Universal：Vue page/component（HTML 注释）+ React hook + 共享类型
// .vue 文件的 missingHeader fix 会匹配 HTML 注释模板；
// .tsx/.jsx 文件因格式不匹配 HTML 模板，会回退到动态占位符
const UNIVERSAL_TEMPLATES = Object.assign({}, VUE_TEMPLATES, { hook: REACT_TEMPLATES.hook });

const FRAMEWORK_TEMPLATES = {
    vue:       VUE_TEMPLATES,
    react:     REACT_TEMPLATES,
    universal: UNIVERSAL_TEMPLATES,
};

// missingHeader fix：按文件类型确定模板候选顺序
// 组件类文件（.vue / .tsx / .jsx）优先 page/component；其余按框架选 JS 类型
const COMPONENT_FILE_EXTS = new Set(['.vue', '.tsx', '.jsx']);
const FRAMEWORK_JS_PREFERRED = {
    vue:       ['composable', 'api', 'util', 'store'],
    react:     ['hook', 'api', 'util', 'store'],
    universal: ['composable', 'hook', 'api', 'util', 'store'],
};

// ─────────────────────────────────────────────
// 字段含义提示（用于报错信息，帮助 AI 理解每个字段该填什么）
// ─────────────────────────────────────────────
const FIELD_HINTS = {
    '@description': 'One-line summary of what this file does (non-obvious intent, not just the file name).',
    '@platform':    'Target runtime: wap, pc, miniapp, all (Vue) or web, mobile, all (React). Use commas for multiple values.',
    '@scope':       'Usage range: internal (this module only), shared (cross-module), or global (project-wide).',
    '@route':       'URL route path only (e.g. /aiweekly or /article/:id). Do NOT use module names, package names, or page titles.',
    '@state':       'External store/module names this file reads/writes (e.g. userStore), or none / props-only. Do NOT describe local refs or animation state.',
    '@props':       'Key public props this component accepts (e.g. title, visible, modelValue), or none if no props.',
    '@emits':       'Key events/callbacks the component exposes (Vue: update:modelValue, click; React: onClick, onChange), or none.',
    '@async':       'Prefer key async function names (e.g. fetchUserInfo, loadConfig); otherwise true/false.',
    '@sideEffect':  'Cross-cutting effects only: localStorage, cookie, analytics, or none. Local UI animation / DOM / ref updates do NOT count.',
};

// ─────────────────────────────────────────────
// 从源码文本中提取文件头注释内容
// - .vue 文件：提取顶部 <!-- --> 块
// - .ts/.js/.tsx/.jsx 文件：提取顶部 block comment 块
// @param {string} src 源码全文
// @param {boolean} isVue 是否为 Vue 文件
// @returns {{ headerText: string, headerEnd: number } | null}
// ─────────────────────────────────────────────
function extractHeader(src, isVue) {
    const trimmed = src.trimStart();
    const leadingSpaces = src.length - trimmed.length;

    if (isVue) {
        const match = trimmed.match(/^<!--([\s\S]*?)-->/);
        if (match) {
            return {
                headerText: match[1],
                headerEnd: leadingSpaces + match[0].length,
            };
        }
    } else {
        const match = trimmed.match(/^\/\*+([\s\S]*?)\*\//);
        if (match) {
            return {
                headerText: match[1],
                headerEnd: leadingSpaces + match[0].length,
            };
        }
    }
    return null;
}

/**
 * 逐行解析头注释中的 @field: value，避免 @type:\s* 跨行误吞下一行内容。
 * @param {string} headerText 头注释内部文本
 * @returns {Map<string, string>} key 为 @fieldName，value 为同行冒号后的内容（可为空串）
 */
function parseHeaderFields(headerText) {
    const fields = new Map();
    for (const line of headerText.split(/\r?\n/)) {
        const match = line.match(/^\s*(?:\*\s*)?(@[\w]+)\s*:\s*(.*)$/);
        if (match) {
            fields.set(match[1], match[2].trim());
        }
    }
    return fields;
}

/**
 * 字段值视为未填写的条件：
 * - 空字符串
 * - 仍含 |（模板枚举占位，如 true | false）
 * - 整段仍是 [hint] 模板占位（如 [route path, e.g. /user/profile]）
 */
function isUnfilledValue(value) {
    if (!value) return true;
    if (value.includes('|')) return true;
    if (/^\[.+\]$/.test(value)) return true;
    return false;
}

function hintSuffix(fieldHints, field) {
    return fieldHints[field] ? `. ${fieldHints[field]}` : '.';
}

module.exports = {
    meta: {
        type: 'suggestion',
        docs: {
            description: '要求 .vue / .ts / .js / .tsx / .jsx 文件包含规范的文件头注释',
            recommended: true,
            url: 'https://github.com/your-org/eslint-plugin-file-header',
        },
        fixable: 'code',
        schema: [
            {
                type: 'object',
                properties: {
                    // 目标框架，控制默认类型映射与模板
                    framework: {
                        type: 'string',
                        enum: ['vue', 'react', 'universal'],
                    },
                    // 自定义各 type 的必填字段（与框架默认配置浅合并）
                    typeFieldMap: {
                        type: 'object',
                        additionalProperties: {
                            type: 'array',
                            items: { type: 'string' },
                        },
                    },
                    // 自定义各 type 的插入模板（与框架默认模板浅合并）
                    templates: {
                        type: 'object',
                        additionalProperties: { type: 'string' },
                    },
                    // 指定合法的 @type 值，超出则报错
                    validTypes: {
                        type: 'array',
                        items: { type: 'string' },
                    },
                    // 忽略不含 @type 的文件（而不是报错）
                    ignoreIfNoType: {
                        type: 'boolean',
                    },
                    // 自定义字段的提示文本（显示在 missingField 报错信息中）
                    fieldHints: {
                        type: 'object',
                        additionalProperties: { type: 'string' },
                    },
                },
                additionalProperties: false,
            },
        ],
        messages: {
            missingHeader:  'Missing file header. Add a comment block at the top of the file containing @type. Run --fix to insert a template with inline hints.',
            missingType:    'File header is missing the @type field. Add @type: <value> to declare this file\'s role (e.g. page | component | composable | hook | api | util | store).',
            invalidType:    '@type value "{{type}}" is not allowed. Valid values: {{validTypes}}.',
            missingField:   '[@type: {{type}}] Missing required field: {{field}}{{hint}}',
            unfilledField:  '[@type: {{type}}] Field {{field}} is empty or still a placeholder{{hint}}',
            deprecatedFile: 'This file is marked as deprecated: {{reason}}',
        },
    },

    create(context) {
        const options = context.options[0] || {};

        // 按 framework 选取基础默认值，再与用户自定义配置浅合并
        const framework    = options.framework || 'vue';
        const baseTypeFieldMap = FRAMEWORK_TYPE_FIELD_MAP[framework];
        const baseTemplates    = FRAMEWORK_TEMPLATES[framework];

        const typeFieldMap   = Object.assign({}, baseTypeFieldMap, options.typeFieldMap);
        const templates      = Object.assign({}, baseTemplates,    options.templates);
        const validTypes     = options.validTypes || Object.keys(typeFieldMap);
        const ignoreIfNoType = options.ignoreIfNoType || false;
        // 用户自定义字段提示与内置提示合并，用户定义优先
        const fieldHints     = Object.assign({}, FIELD_HINTS, options.fieldHints);

        const filename = getFilename(context);
        const ext = path.extname(filename).toLowerCase();

        // 不支持的扩展名直接跳过（如 .json、.css）
        const supported = ['.vue', '.ts', '.js', '.tsx', '.jsx'];
        if (!supported.includes(ext)) return {};

        const isVue = ext === '.vue';
        const src = getSourceCode(context).getText();

        return {
            Program(node) {
                const result = extractHeader(src, isVue);

                // ① 完全没有头注释
                if (!result) {
                    if (ignoreIfNoType) return;
                    context.report({
                        node,
                        loc: { line: 1, column: 0 },
                        messageId: 'missingHeader',
                        fix(fixer) {
                            // 按文件扩展名确定候选类型顺序
                            const isComponentFile = COMPONENT_FILE_EXTS.has(ext);
                            const preferred = isComponentFile
                                ? ['page', 'component']
                                : FRAMEWORK_JS_PREFERRED[framework];

                            // 只选用与当前文件注释格式匹配的模板：
                            // .vue 文件需要 HTML 注释（<!-- -->），其余需要块注释（/* */）
                            const matchedType = preferred.find(t => {
                                if (!templates[t]) return false;
                                const tmpl = templates[t].trimStart();
                                return isVue ? tmpl.startsWith('<!--') : !tmpl.startsWith('<!--');
                            });

                            // 无匹配模板时，动态生成通用占位符
                            const fallbackTypes = validTypes.join(' | ');
                            const template = matchedType
                                ? templates[matchedType]
                                : (isVue
                                    ? `<!--\n  @type: ${fallbackTypes}\n  @description: [one-line summary of this file's purpose]\n-->\n`
                                    : `/*\n * @type: ${fallbackTypes}\n * @description: [one-line summary of this file's purpose]\n */\n`);

                            return fixer.replaceTextRange([0, 0], template);
                        },
                    });
                    return;
                }

                const { headerText } = result;
                const parsedFields = parseHeaderFields(headerText);

                const reportUnfilled = (typeLabel, fields) => {
                    fields.forEach(field => {
                        context.report({
                            node,
                            loc: { line: 1, column: 0 },
                            messageId: 'unfilledField',
                            data: {
                                type: typeLabel,
                                field,
                                hint: hintSuffix(fieldHints, field),
                            },
                        });
                    });
                };

                // ② 有注释块但没有 @type，或 @type 值为空 / 占位未填
                const hasTypeField = parsedFields.has('@type');
                const rawType = hasTypeField ? parsedFields.get('@type') : null;
                const typeMissing = !hasTypeField || isUnfilledValue(rawType);

                if (typeMissing) {
                    if (ignoreIfNoType) return;
                    context.report({
                        node,
                        loc: { line: 1, column: 0 },
                        messageId: 'missingType',
                    });
                    // @type 未确定时，仍报告头注释中其他已声明但值为空的字段
                    const emptyDeclaredFields = [...parsedFields.entries()]
                        .filter(([field, value]) => field !== '@type' && isUnfilledValue(value))
                        .map(([field]) => field);
                    reportUnfilled('?', emptyDeclaredFields);
                    return;
                }

                const type = rawType;

                // ③ @type 不在允许列表中
                if (!validTypes.includes(type)) {
                    context.report({
                        node,
                        loc: { line: 1, column: 0 },
                        messageId: 'invalidType',
                        data: { type, validTypes: validTypes.join(', ') },
                    });
                    return;
                }

                // ⑤ @deprecated 警告：编辑废弃文件时提示
                if (parsedFields.has('@deprecated')) {
                    const reason = parsedFields.get('@deprecated') || '无说明';
                    context.report({
                        node,
                        loc: { line: 1, column: 0 },
                        messageId: 'deprecatedFile',
                        data: { reason },
                    });
                    // 不 return，继续校验必填字段（文件仍可能被使用）
                }

                // ④ 检查必填字段：每个缺失字段单独一条报错，IDE 可同时显示所有问题
                const requiredFields = typeFieldMap[type] || [];
                const missingFields = requiredFields.filter(field => !parsedFields.has(field));
                const unfilledFields = requiredFields.filter(field => {
                    if (!parsedFields.has(field)) return false;
                    return isUnfilledValue(parsedFields.get(field));
                });

                missingFields.forEach((field, index) => {
                    context.report({
                        node,
                        loc: { line: 1, column: 0 },
                        messageId: 'missingField',
                        data: { type, field, hint: hintSuffix(fieldHints, field) },
                        // fix 只挂在第一条报错上，一次性插入所有缺失字段，避免多个 fix 互相冲突
                        fix: index === 0 ? (fixer) => {
                            const { headerEnd } = result;
                            const insertions = missingFields
                                .map(f => (isVue ? `  ${f}: ` : ` * ${f}: `))
                                .join('\n');

                            // 通过 headerEnd 精确定位头注释的关闭标记，
                            // 避免 lastIndexOf 在 Vue 模板内嵌注释时找到错误位置
                            const closeStr = isVue ? '-->' : ' */';
                            const closeStart = headerEnd - closeStr.length;

                            return fixer.replaceTextRange(
                                [closeStart, headerEnd],
                                insertions + '\n' + closeStr
                            );
                        } : null,
                    });
                });

                // ⑥ 必填字段已声明但值为空 / [hint] / 含 | 占位
                reportUnfilled(type, unfilledFields);
            },
        };
    },
};
