'use strict';

const { createRuleTester } = require('./rule-tester-config');
const rule = require('../lib/rules/require-file-header');

// ─────────────────────────────────────────────
// .ts / .js 文件测试
// ─────────────────────────────────────────────
const tsTester = createRuleTester();

tsTester.run('require-file-header (.ts files)', rule, {
    valid: [
        // composable：含所有必填字段
        {
            filename: 'src/composables/useVideo.ts',
            code: `/**\n * @type: composable\n * @description: 管理视频播放状态\n * @state: videoStore\n * @async: true\n * @sideEffect: 写 localStorage 缓存\n */\nexport function useVideo() {}`,
        },
        // api：含所有必填字段
        {
            filename: 'src/api/fetchGroup.ts',
            code: `/**\n * @type: api\n * @description: 获取群组信息\n * @async: true\n * @sideEffect: 无\n */\nexport async function fetchGroup() {}`,
        },
        // util：只需 @description
        {
            filename: 'src/utils/format.ts',
            code: `/**\n * @type: util\n * @description: 时间格式化工具\n */\nexport function formatDate() {}`,
        },
        // 单星号 /* 头注释（与 JSDoc 插件不冲突的推荐格式）
        {
            filename: 'src/composables/usePlayer.ts',
            code: `/*\n * @type: composable\n * @description: manages player\n * @state: none\n * @async: false\n * @sideEffect: none\n */\nexport function usePlayer() {}`,
        },
        // ignoreIfNoType：无 @type 时跳过
        {
            filename: 'src/legacy.ts',
            code: `// 老文件，无注释`,
            options: [{ ignoreIfNoType: true }],
        },
        // 非目标扩展名（.other）：规则不生效，代码可正常解析
        {
            filename: 'src/readme.other',
            code: `export const x = 1;`,
        },
        // ignoreIfNoType：完全没有头注释也跳过
        {
            filename: 'src/legacy-no-header.ts',
            code: `export const x = 1;`,
            options: [{ ignoreIfNoType: true }],
        },
    ],

    invalid: [
        // ① 完全没有头注释 → fix 插入 composable 默认模板（DEFAULT_TEMPLATES 中 JS 类型的第一个）
        {
            filename: 'src/composables/useVideo.ts',
            code: `export function useVideo() {}`,
            errors: [{ messageId: 'missingHeader' }],
            output: `/*\n * @type: composable\n * @description: [one-line summary of what this composable encapsulates]\n * @state: [store names this composable reads/writes — or "none"]\n * @async: [key async function names — or true/false]\n * @sideEffect: [side effects: localStorage | cookie | analytics | none]\n */\nexport function useVideo() {}`,
        },
        // ② 有注释但缺少 @type → 无 fix
        {
            filename: 'src/composables/useVideo.ts',
            code: `/**\n * @description: 管理视频播放状态\n */\nexport function useVideo() {}`,
            errors: [{ messageId: 'missingType' }],
            output: null,
        },
        // ③ @type 值不在允许列表
        {
            filename: 'src/foo.ts',
            code: `/**\n * @type: unknown\n * @description: test\n */\nexport function foo() {}`,
            options: [{ validTypes: ['composable', 'api', 'util'] }],
            errors: [{ messageId: 'invalidType' }],
            output: null,
        },
        // ④ composable 缺少必填字段 → fix 在注释末尾插入
        {
            filename: 'src/composables/useVideo.ts',
            code: `/**\n * @type: composable\n * @description: 管理视频播放状态\n */\nexport function useVideo() {}`,
            errors: [{ messageId: 'missingField' }, { messageId: 'missingField' }, { messageId: 'missingField' }],
            output: `/**\n * @type: composable\n * @description: 管理视频播放状态\n * @state: \n * @async: \n * @sideEffect: \n */\nexport function useVideo() {}`,
        },
        // ⑤ 自定义 typeFieldMap 生效
        {
            filename: 'src/store/video.ts',
            code: `/**\n * @type: store\n * @description: 视频状态\n */\nexport const useVideoStore = () => {}`,
            options: [{ typeFieldMap: { store: ['@description', '@state', '@sideEffect'] } }],
            errors: [{ messageId: 'missingField' }, { messageId: 'missingField' }],
            output: `/**\n * @type: store\n * @description: 视频状态\n * @state: \n * @sideEffect: \n */\nexport const useVideoStore = () => {}`,
        },
        // ⑥ unfilledField：字段值仍含 | 占位符，且报错带字段 hint
        {
            filename: 'src/composables/useVideo.ts',
            code: `/*\n * @type: composable\n * @description: manages video\n * @state: none\n * @async: true | false\n * @sideEffect: none\n */\nexport function useVideo() {}`,
            errors: [{
                messageId: 'unfilledField',
                data: {
                    type: 'composable',
                    field: '@async',
                    hint: '. Prefer key async function names (e.g. fetchUserInfo, loadConfig); otherwise true/false.',
                },
            }],
            output: null,
        },
        // ⑥b unfilledField：整段仍是 [hint] 模板占位
        {
            filename: 'src/composables/useVideo.ts',
            code: `/*\n * @type: composable\n * @description: manages video\n * @state: [store names this composable reads/writes — or "none"]\n * @async: false\n * @sideEffect: none\n */\nexport function useVideo() {}`,
            errors: [{
                message: /Field @state is empty or still a placeholder.*Do NOT describe local refs/,
            }],
            output: null,
        },
        // ⑦ fieldHints：自定义字段报错提示
        {
            filename: 'src/router/user.ts',
            code: `/*\n * @type: router\n * @description: user routes\n */\nexport default {};`,
            options: [{
                typeFieldMap: { router: ['@description', '@method', '@path'] },
                validTypes: ['router'],
                fieldHints: {
                    '@method': 'HTTP method: GET | POST | PUT | DELETE.',
                },
            }],
            errors: [
                {
                    message: /Missing required field: @method.*HTTP method: GET \| POST \| PUT \| DELETE/,
                },
                {
                    message: /Missing required field: @path\./,
                },
            ],
            output: `/*\n * @type: router\n * @description: user routes\n * @method: \n * @path: \n */\nexport default {};`,
        },
        // ⑧ @type 为空时不跨行误读下一行，同时报告其他空字段（带 hint）
        {
            filename: 'src/composables/useScreenConfig.ts',
            code: `/*\n * @type:\n * @scope:\n * @description:\n * @state:\n * @async:\n * @sideEffect:\n */\nexport function useScreenConfig() {}`,
            errors: [
                { messageId: 'missingType' },
                { messageId: 'unfilledField' },
                { messageId: 'unfilledField' },
                { messageId: 'unfilledField' },
                { messageId: 'unfilledField' },
                { messageId: 'unfilledField' },
            ],
            output: null,
        },
        // ⑨ @type 已填但其他必填字段声明为空行 → 全部 unfilledField（含如何填写的 hint）
        {
            filename: 'src/composables/useScreenConfig.ts',
            code: `/*\n * @type: composable\n * @description:\n * @state:\n * @async:\n * @sideEffect:\n */\nexport function useScreenConfig() {}`,
            errors: [
                {
                    message: /Field @description is empty or still a placeholder.*One-line summary/,
                },
                {
                    message: /Field @state is empty or still a placeholder.*Do NOT describe local refs/,
                },
                {
                    message: /Field @async is empty or still a placeholder.*Prefer key async function names/,
                },
                {
                    message: /Field @sideEffect is empty or still a placeholder.*Cross-cutting effects only/,
                },
            ],
            output: null,
        },
    ],
});

// ─────────────────────────────────────────────
// .vue 文件测试（需要 vue-eslint-parser）
// ─────────────────────────────────────────────
const vueTester = createRuleTester({
    parser: require.resolve('vue-eslint-parser'),
});

vueTester.run('require-file-header (.vue files)', rule, {
    valid: [
        // page：含所有必填字段
        {
            filename: 'src/pages/Home.vue',
            code: `<!--\n  @type: page\n  @description: 首页\n  @platform: wap\n  @route: /home\n  @state: videoStore\n  @async: fetchGroupInfo\n  @sideEffect: 触发 PV/UV 埋点\n-->\n<template><div>hello</div></template>`,
        },
        // component：含所有必填字段（含 @props / @emits）
        {
            filename: 'src/components/VideoCard.vue',
            code: `<!--\n  @type: component\n  @description: 视频卡片\n  @platform: wap\n  @scope: shared\n  @state: props-only\n  @props: title, coverUrl\n  @emits: click, share\n  @sideEffect: 无\n-->\n<template><div>hello</div></template>`,
        },
        // component：无 props/emits 时允许填 none
        {
            filename: 'src/components/Divider.vue',
            code: `<!--\n  @type: component\n  @description: 分割线\n  @platform: all\n  @scope: shared\n  @state: none\n  @props: none\n  @emits: none\n  @sideEffect: none\n-->\n<template><hr /></template>`,
        },
    ],

    invalid: [
        // ① Vue 文件缺少头注释 → fix 插入 page 默认模板（DEFAULT_TEMPLATES 中 Vue 类型的第一个）
        {
            filename: 'src/pages/Home.vue',
            code: `<template><div>hello</div></template>`,
            errors: [{ messageId: 'missingHeader' }],
            output: `<!--\n  @type: page\n  @description: [one-line summary of this page's purpose]\n  @platform: [wap | pc | miniapp | all — target runtime platform]\n  @route: [route path, e.g. /user/profile or /article/:id]\n  @state: [store names this page reads/writes, e.g. userStore — or "none"]\n  @async: [key async function names — or true/false]\n  @sideEffect: [side effects: localStorage | cookie | analytics | none]\n-->\n<template><div>hello</div></template>`,
        },
        // ② Vue 文件缺少 @type
        {
            filename: 'src/pages/Home.vue',
            code: `<!--\n  @platform: wap\n  @route: /home\n-->\n<template><div>hello</div></template>`,
            errors: [{ messageId: 'missingType' }],
            output: null,
        },
        // ③ page 类型缺少必填字段 → fix 插入缺失字段
        {
            filename: 'src/pages/Home.vue',
            code: `<!--\n  @type: page\n  @platform: wap\n-->\n<template><div>hello</div></template>`,
            errors: [{ messageId: 'missingField' }, { messageId: 'missingField' }, { messageId: 'missingField' }, { messageId: 'missingField' }, { messageId: 'missingField' }],
            output: `<!--\n  @type: page\n  @platform: wap\n  @description: \n  @route: \n  @state: \n  @async: \n  @sideEffect: \n-->\n<template><div>hello</div></template>`,
        },
        // ③b component 缺少 @props / @emits
        {
            filename: 'src/components/VideoCard.vue',
            code: `<!--\n  @type: component\n  @description: 视频卡片\n  @platform: wap\n  @scope: shared\n  @state: props-only\n  @sideEffect: none\n-->\n<template><div /></template>`,
            errors: [
                { message: /Missing required field: @props.*none if no props/ },
                { message: /Missing required field: @emits.*or none/ },
            ],
            output: `<!--\n  @type: component\n  @description: 视频卡片\n  @platform: wap\n  @scope: shared\n  @state: props-only\n  @sideEffect: none\n  @props: \n  @emits: \n-->\n<template><div /></template>`,
        },
        // ④ unfilledField：@platform 仍含 | 占位
        {
            filename: 'src/pages/Home.vue',
            code: `<!--\n  @type: page\n  @description: home\n  @platform: wap | pc\n  @route: /home\n  @state: none\n  @async: false\n  @sideEffect: none\n-->\n<template><div /></template>`,
            errors: [{ messageId: 'unfilledField' }],
            output: null,
        },
        // ⑤ @type 为 "page | component" 占位 → 视为 missingType
        {
            filename: 'src/pages/Placeholder.vue',
            code: `<!--\n  @type: page | component\n  @description: home\n-->\n<template><div /></template>`,
            errors: [{ messageId: 'missingType' }],
            output: null,
        },
    ],
});

// ─────────────────────────────────────────────
// React 框架测试（framework: 'react'）
// ─────────────────────────────────────────────
const reactTester = createRuleTester();

reactTester.run('require-file-header (framework: react, .ts files)', rule, {
    valid: [
        // hook：含所有必填字段
        {
            filename: 'src/hooks/useVideo.ts',
            code: `/**\n * @type: hook\n * @description: 管理视频播放状态\n * @state: videoStore\n * @async: true\n * @sideEffect: 写 localStorage 缓存\n */\nexport function useVideo() {}`,
            options: [{ framework: 'react' }],
        },
        // api：与 Vue 相同必填字段
        {
            filename: 'src/api/fetchGroup.ts',
            code: `/**\n * @type: api\n * @description: 获取群组信息\n * @async: true\n * @sideEffect: 无\n */\nexport async function fetchGroup() {}`,
            options: [{ framework: 'react' }],
        },
        // composable 不在 React 合法列表中，但通过 validTypes 自定义可以通过
        {
            filename: 'src/hooks/useVideo.ts',
            code: `/**\n * @type: hook\n * @description: 视频\n * @state: none\n * @async: false\n * @sideEffect: 无\n */\nexport function useVideo() {}`,
            options: [{ framework: 'react', validTypes: ['hook', 'api', 'util', 'store'] }],
        },
    ],

    invalid: [
        // ① React .ts 文件缺少头注释 → fix 插入 hook 模板（JS 类型第一个）
        {
            filename: 'src/hooks/useVideo.ts',
            code: `export function useVideo() {}`,
            errors: [{ messageId: 'missingHeader' }],
            options: [{ framework: 'react' }],
            output: `/*\n * @type: hook\n * @description: [one-line summary of what this hook encapsulates]\n * @state: [store names this hook reads/writes — or "none"]\n * @async: [key async function names — or true/false]\n * @sideEffect: [side effects: localStorage | cookie | analytics | none]\n */\nexport function useVideo() {}`,
        },
        // ② composable 在 React 模式下不合法
        {
            filename: 'src/hooks/useVideo.ts',
            code: `/**\n * @type: composable\n * @description: 管理视频\n * @state: videoStore\n * @async: true\n * @sideEffect: 无\n */\nexport function useVideo() {}`,
            errors: [{ messageId: 'invalidType' }],
            options: [{ framework: 'react' }],
            output: null,
        },
        // ③ hook 缺少必填字段 → fix 在注释末尾插入
        {
            filename: 'src/hooks/useVideo.ts',
            code: `/**\n * @type: hook\n * @description: 管理视频播放状态\n */\nexport function useVideo() {}`,
            errors: [{ messageId: 'missingField' }, { messageId: 'missingField' }, { messageId: 'missingField' }],
            options: [{ framework: 'react' }],
            output: `/**\n * @type: hook\n * @description: 管理视频播放状态\n * @state: \n * @async: \n * @sideEffect: \n */\nexport function useVideo() {}`,
        },
    ],
});

// React .tsx 组件文件测试
const reactTsxTester = createRuleTester();

reactTsxTester.run('require-file-header (framework: react, .tsx files)', rule, {
    valid: [
        // React component .tsx：含所有必填字段
        {
            filename: 'src/components/VideoCard.tsx',
            code: `/**\n * @type: component\n * @description: 视频卡片\n * @platform: web\n * @scope: shared\n * @state: props-only\n * @props: title, coverUrl\n * @emits: onClick, onShare\n * @sideEffect: 无\n */\nexport function VideoCard() { return null; }`,
            options: [{ framework: 'react' }],
        },
        // React page .tsx：含所有必填字段
        {
            filename: 'src/pages/Home.tsx',
            code: `/**\n * @type: page\n * @description: 首页\n * @platform: web\n * @route: /home\n * @state: videoStore\n * @async: fetchGroupInfo\n * @sideEffect: 触发 PV/UV 埋点\n */\nexport default function Home() { return null; }`,
            options: [{ framework: 'react' }],
        },
        // React component：@props / @emits 允许填 none
        {
            filename: 'src/components/Badge.tsx',
            code: `/**\n * @type: component\n * @description: 纯展示徽章\n * @platform: web\n * @scope: internal\n * @state: none\n * @props: none\n * @emits: none\n * @sideEffect: none\n */\nexport function Badge() { return null; }`,
            options: [{ framework: 'react' }],
        },
    ],

    invalid: [
        // ① React .tsx 文件缺少头注释 → fix 插入 page 模板（JSDoc 格式）
        {
            filename: 'src/pages/Home.tsx',
            code: `export default function Home() { return null; }`,
            errors: [{ messageId: 'missingHeader' }],
            options: [{ framework: 'react' }],
            output: `/*\n * @type: page\n * @description: [one-line summary of this page's purpose]\n * @platform: [web | mobile | all — target runtime platform]\n * @route: [route path, e.g. /user/profile or /article/:id]\n * @state: [store/hook names this page depends on — or "none"]\n * @async: [key async function names — or true/false]\n * @sideEffect: [side effects: localStorage | cookie | analytics | none]\n */\nexport default function Home() { return null; }`,
        },
        // ② React component 缺少必填字段 → fix 插入（含 @props / @emits）
        {
            filename: 'src/components/VideoCard.tsx',
            code: `/**\n * @type: component\n * @platform: web\n */\nexport function VideoCard() { return null; }`,
            errors: [
                { messageId: 'missingField' },
                { messageId: 'missingField' },
                { messageId: 'missingField' },
                { messageId: 'missingField' },
                { messageId: 'missingField' },
                { messageId: 'missingField' },
            ],
            options: [{ framework: 'react' }],
            output: `/**\n * @type: component\n * @platform: web\n * @description: \n * @scope: \n * @state: \n * @props: \n * @emits: \n * @sideEffect: \n */\nexport function VideoCard() { return null; }`,
        },
    ],
});

// ─────────────────────────────────────────────
// Universal 框架测试（framework: 'universal'）
// ─────────────────────────────────────────────
const universalTsTester = createRuleTester();

universalTsTester.run('require-file-header (framework: universal, .ts files)', rule, {
    valid: [
        // composable 在 universal 模式下合法
        {
            filename: 'src/composables/useVideo.ts',
            code: `/**\n * @type: composable\n * @description: Vue composable\n * @state: videoStore\n * @async: true\n * @sideEffect: 无\n */\nexport function useVideo() {}`,
            options: [{ framework: 'universal' }],
        },
        // hook 在 universal 模式下也合法
        {
            filename: 'src/hooks/useVideo.ts',
            code: `/**\n * @type: hook\n * @description: React hook\n * @state: none\n * @async: false\n * @sideEffect: 无\n */\nexport function useVideo() {}`,
            options: [{ framework: 'universal' }],
        },
    ],

    invalid: [
        // universal .ts 缺头注释 → fix 插入 composable 模板（JS 类型第一个）
        {
            filename: 'src/composables/useVideo.ts',
            code: `export function useVideo() {}`,
            errors: [{ messageId: 'missingHeader' }],
            options: [{ framework: 'universal' }],
            output: `/*\n * @type: composable\n * @description: [one-line summary of what this composable encapsulates]\n * @state: [store names this composable reads/writes — or "none"]\n * @async: [key async function names — or true/false]\n * @sideEffect: [side effects: localStorage | cookie | analytics | none]\n */\nexport function useVideo() {}`,
        },
    ],
});

const universalVueTester = createRuleTester({
    parser: require.resolve('vue-eslint-parser'),
});

universalVueTester.run('require-file-header (framework: universal, .vue files)', rule, {
    valid: [
        // Vue page 在 universal 模式下合法（HTML 注释格式）
        {
            filename: 'src/pages/Home.vue',
            code: `<!--\n  @type: page\n  @description: 首页\n  @platform: wap\n  @route: /home\n  @state: videoStore\n  @async: fetchGroupInfo\n  @sideEffect: 触发 PV/UV 埋点\n-->\n<template><div>hello</div></template>`,
            options: [{ framework: 'universal' }],
        },
    ],

    invalid: [
        // universal .vue 缺头注释 → fix 插入 Vue page 模板（HTML 注释格式匹配 .vue 文件）
        {
            filename: 'src/pages/Home.vue',
            code: `<template><div>hello</div></template>`,
            errors: [{ messageId: 'missingHeader' }],
            options: [{ framework: 'universal' }],
            output: `<!--\n  @type: page\n  @description: [one-line summary of this page's purpose]\n  @platform: [wap | pc | miniapp | all — target runtime platform]\n  @route: [route path, e.g. /user/profile or /article/:id]\n  @state: [store names this page reads/writes, e.g. userStore — or "none"]\n  @async: [key async function names — or true/false]\n  @sideEffect: [side effects: localStorage | cookie | analytics | none]\n-->\n<template><div>hello</div></template>`,
        },
    ],
});

// ─────────────────────────────────────────────
// @deprecated 字段检测测试
// ─────────────────────────────────────────────
const deprecatedTester = createRuleTester();

deprecatedTester.run('require-file-header (@deprecated field)', rule, {
    valid: [
        // 无 @deprecated：正常通过
        {
            filename: 'src/utils/format.ts',
            code: `/**\n * @type: util\n * @description: 时间格式化工具\n */\nexport function formatDate() {}`,
        },
    ],

    invalid: [
        // 含 @deprecated：报 deprecatedFile 警告，同时仍校验必填字段
        {
            filename: 'src/utils/oldFormat.ts',
            code: `/**\n * @type: util\n * @description: 旧版格式化\n * @deprecated: 请使用 ./newFormat 替代\n */\nexport function formatDate() {}`,
            errors: [{ messageId: 'deprecatedFile' }],
            output: null,
        },
        // @deprecated 同时缺少必填字段 → 两个错误都上报，fix 补全缺失字段
        {
            filename: 'src/utils/oldFormat.ts',
            code: `/**\n * @type: util\n * @deprecated: 请使用新版\n */\nexport function formatDate() {}`,
            errors: [
                { messageId: 'deprecatedFile' },
                { messageId: 'missingField' },
            ],
            output: `/**\n * @type: util\n * @deprecated: 请使用新版\n * @description: \n */\nexport function formatDate() {}`,
        },
    ],
});

// ─────────────────────────────────────────────
// no-deprecated-import 规则测试
// ─────────────────────────────────────────────
const noDeprecatedImportRule = require('../lib/rules/no-deprecated-import');
const importTester = createRuleTester();

const FIXTURES = require('path').resolve(__dirname, 'fixtures');

importTester.run('no-deprecated-import', noDeprecatedImportRule, {
    valid: [
        // import 非废弃文件：通过
        {
            filename: `${FIXTURES}/consumer.ts`,
            code: `import { formatDate } from './normal-util';`,
        },
        // import node_modules：跳过
        {
            filename: `${FIXTURES}/consumer.ts`,
            code: `import { ref } from 'vue';`,
        },
        // import 路径别名：跳过（不是相对路径）
        {
            filename: `${FIXTURES}/consumer.ts`,
            code: `import { formatDate } from '@/utils/format';`,
        },
    ],

    invalid: [
        // import 带 @deprecated 的文件 → 报 importDeprecated
        {
            filename: `${FIXTURES}/consumer.ts`,
            code: `import { formatDate } from './deprecated-util';`,
            errors: [{ messageId: 'importDeprecated' }],
        },
        // 单星号 /* 头注释的废弃文件也能被识别
        {
            filename: `${FIXTURES}/consumer.ts`,
            code: `import { formatDate } from './deprecated-util-single-star';`,
            errors: [{ messageId: 'importDeprecated' }],
        },
    ],
});

console.log('✅ 所有测试通过');
