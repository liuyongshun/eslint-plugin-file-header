'use strict';

/**
 * eslint-plugin-ai-context-header 插件入口
 *
 * 提供两条 ESLint 规则：
 * - require-file-header：校验文件头 AI 上下文注释（@type、必填字段、@deprecated 等）
 * - no-deprecated-import：禁止 import 带有 @deprecated 头注释的相对路径模块
 *
 * 同时导出多套预设配置（recommended / strict × vue / react / universal），
 * 便于在 .eslintrc 或 eslint.config.js 中一行接入。
 */

const requireFileHeader = require('./rules/require-file-header');
const noDeprecatedImport = require('./rules/no-deprecated-import');

module.exports = {
    rules: {
        'require-file-header': requireFileHeader,
        'no-deprecated-import': noDeprecatedImport,
    },

    configs: {
        // ── 向后兼容预设（Vue，默认）──────────────────────────────────────
        // 宽松模式：warn 级别，不阻断提交，适合存量项目渐进接入
        recommended: {
            plugins: ['ai-context-header'],
            rules: {
                'ai-context-header/require-file-header': 'warn',
                'ai-context-header/no-deprecated-import': 'warn',
            },
        },
        // 严格模式：error 级别，适合新项目或强制执行阶段
        strict: {
            plugins: ['ai-context-header'],
            rules: {
                'ai-context-header/require-file-header': 'error',
                'ai-context-header/no-deprecated-import': 'error',
            },
        },

        // ── Vue 显式预设 ─────────────────────────────────────────────────
        'recommended-vue': {
            plugins: ['ai-context-header'],
            rules: {
                'ai-context-header/require-file-header': ['warn', { framework: 'vue' }],
                'ai-context-header/no-deprecated-import': 'warn',
            },
        },
        'strict-vue': {
            plugins: ['ai-context-header'],
            rules: {
                'ai-context-header/require-file-header': ['error', { framework: 'vue' }],
                'ai-context-header/no-deprecated-import': 'error',
            },
        },

        // ── React 预设 ───────────────────────────────────────────────────
        'recommended-react': {
            plugins: ['ai-context-header'],
            rules: {
                'ai-context-header/require-file-header': ['warn', { framework: 'react' }],
                'ai-context-header/no-deprecated-import': 'warn',
            },
        },
        'strict-react': {
            plugins: ['ai-context-header'],
            rules: {
                'ai-context-header/require-file-header': ['error', { framework: 'react' }],
                'ai-context-header/no-deprecated-import': 'error',
            },
        },

        // ── Universal 预设（单仓库同时包含 Vue 与 React 代码）────────────
        'recommended-universal': {
            plugins: ['ai-context-header'],
            rules: {
                'ai-context-header/require-file-header': ['warn', { framework: 'universal' }],
                'ai-context-header/no-deprecated-import': 'warn',
            },
        },
        'strict-universal': {
            plugins: ['ai-context-header'],
            rules: {
                'ai-context-header/require-file-header': ['error', { framework: 'universal' }],
                'ai-context-header/no-deprecated-import': 'error',
            },
        },
    },
};
