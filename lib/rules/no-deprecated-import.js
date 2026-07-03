'use strict';

/**
 * ESLint 规则：no-deprecated-import
 *
 * 在 import 语句处检测被导入文件是否带有 @deprecated 头注释。
 * 与 require-file-header 的 deprecatedFile（编辑废弃文件时警告）形成互补：
 * - deprecatedFile：改废弃文件本身时提醒
 * - no-deprecated-import：引用废弃文件时提醒
 *
 * 限制：
 * - 仅处理相对路径（./ 或 ../），忽略 node_modules 与路径别名（@/ 等）
 * - 通过 fs 读取目标文件头，带简单缓存避免重复 IO
 */

const path = require('path');
const fs = require('fs');
const { getFilename } = require('../utils/eslint-context');

/**
 * 从源码文本顶部提取文件头注释块。
 * - .vue：匹配首个 <!-- ... -->
 * - 其他：匹配首个块注释（单星号或双星号形式）
 *
 * @param {string} src 文件全文
 * @param {boolean} isVue 是否为 .vue 文件
 * @returns {{ headerText: string, headerEnd: number } | null}
 */
function extractHeader(src, isVue) {
    const trimmed = src.trimStart();
    const leadingSpaces = src.length - trimmed.length;

    if (isVue) {
        const match = trimmed.match(/^<!--([\s\S]*?)-->/);
        if (match) {
            return { headerText: match[1], headerEnd: leadingSpaces + match[0].length };
        }
    } else {
        // \*+ 同时兼容单星号 /* 与双星号 /**，避免与 JSDoc 插件冲突的单星号头注释也能被识别
        const match = trimmed.match(/^\/\*+([\s\S]*?)\*\//);
        if (match) {
            return { headerText: match[1], headerEnd: leadingSpaces + match[0].length };
        }
    }
    return null;
}

/** 解析相对 import 时依次尝试的后缀（含 index 入口） */
const RESOLVE_EXTS = [
    '',
    '.ts', '.tsx', '.js', '.jsx', '.vue',
    '/index.ts', '/index.tsx', '/index.js', '/index.jsx',
];

/**
 * 将相对 import 路径解析为磁盘上的实际文件路径。
 *
 * @param {string} importSource import 字符串（如 './deprecated-util'）
 * @param {string} fromFile 当前被 lint 的文件绝对路径
 * @returns {string | null} 存在的文件路径，找不到则 null
 */
function resolveImport(importSource, fromFile) {
    const dir = path.dirname(fromFile);
    const base = path.resolve(dir, importSource);
    for (const ext of RESOLVE_EXTS) {
        const candidate = base + ext;
        if (fs.existsSync(candidate)) return candidate;
    }
    return null;
}

/** 文件路径 → @deprecated 说明文案；null 表示非废弃或无头注释 */
const headerCache = new Map();

/**
 * 读取目标文件头，若含 @deprecated 则返回废弃说明。
 * 结果按文件路径缓存，同一文件被多处 import 时只读一次磁盘。
 *
 * @param {string} filePath 目标文件绝对路径
 * @returns {string | null}
 */
function getDeprecatedReason(filePath) {
    if (headerCache.has(filePath)) return headerCache.get(filePath);

    let content;
    try {
        content = fs.readFileSync(filePath, 'utf-8');
    } catch {
        headerCache.set(filePath, null);
        return null;
    }

    const isVue = path.extname(filePath).toLowerCase() === '.vue';
    const result = extractHeader(content, isVue);
    if (!result) {
        headerCache.set(filePath, null);
        return null;
    }

    const match = result.headerText.match(/@deprecated:\s*([^\n\r]+)/);
    const reason = match ? (match[1].trim() || '无说明') : null;
    headerCache.set(filePath, reason);
    return reason;
}

module.exports = {
    meta: {
        type: 'suggestion',
        docs: {
            description: '禁止 import 带有 @deprecated 头注释的文件',
            recommended: true,
            url: 'https://github.com/your-org/eslint-plugin-file-header',
        },
        schema: [],
        messages: {
            importDeprecated: '导入的文件 "{{importPath}}" 已标记为废弃：{{reason}}',
        },
    },

    create(context) {
        const currentFile = getFilename(context);

        // stdin / 虚拟文件无法解析相对路径，直接跳过
        if (!currentFile || currentFile === '<input>') return {};

        return {
            ImportDeclaration(node) {
                const importSource = node.source.value;

                // 只处理相对路径；node_modules、@/ 别名等不在此规则范围
                if (!importSource.startsWith('.')) return;

                const resolved = resolveImport(importSource, currentFile);
                if (!resolved) return;

                const reason = getDeprecatedReason(resolved);
                if (!reason) return;

                context.report({
                    node,
                    messageId: 'importDeprecated',
                    data: {
                        importPath: importSource,
                        reason,
                    },
                });
            },
        };
    },
};
