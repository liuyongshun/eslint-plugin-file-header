'use strict';

/**
 * eslint-plugin-ai-context-header 插件入口
 *
 * 提供两条 ESLint 规则：
 * - require-file-header：校验文件头 AI 上下文注释（@type、必填字段、@deprecated 等）
 * - no-deprecated-import：禁止 import 带有 @deprecated 头注释的相对路径模块
 *
 * 预设配置：
 * - configs.recommended-vue 等：ESLint 7/8 的 .eslintrc 格式（extends 使用）
 * - configs['flat/recommended-vue'] 等：ESLint 9/10 flat config（eslint.config.js 使用）
 */

const { version } = require('../package.json');
const requireFileHeader = require('./rules/require-file-header');
const noDeprecatedImport = require('./rules/no-deprecated-import');

const PLUGIN_NAME = 'ai-context-header';

const rules = {
    'require-file-header': requireFileHeader,
    'no-deprecated-import': noDeprecatedImport,
};

/**
 * 生成 ESLint 9/10 flat config 预设对象。
 * @param {import('eslint').Linter.RuleEntry} requireFileHeaderRule
 * @param {import('eslint').Linter.RuleEntry} noDeprecatedImportRule
 */
function createFlatConfig(requireFileHeaderRule, noDeprecatedImportRule) {
    return {
        name: `${PLUGIN_NAME}/config`,
        plugins: {
            [PLUGIN_NAME]: plugin,
        },
        rules: {
            [`${PLUGIN_NAME}/require-file-header`]: requireFileHeaderRule,
            [`${PLUGIN_NAME}/no-deprecated-import`]: noDeprecatedImportRule,
        },
    };
}

/** @type {import('eslint').ESLint.Plugin} */
const plugin = {
    meta: {
        name: 'eslint-plugin-ai-context-header',
        version,
    },
    rules,
    configs: {},
};

// ── ESLint 7/8：legacy .eslintrc 预设 ─────────────────────────────────────
plugin.configs.recommended = {
    plugins: [PLUGIN_NAME],
    rules: {
        [`${PLUGIN_NAME}/require-file-header`]: 'warn',
        [`${PLUGIN_NAME}/no-deprecated-import`]: 'warn',
    },
};
plugin.configs.strict = {
    plugins: [PLUGIN_NAME],
    rules: {
        [`${PLUGIN_NAME}/require-file-header`]: 'error',
        [`${PLUGIN_NAME}/no-deprecated-import`]: 'error',
    },
};
plugin.configs['recommended-vue'] = {
    plugins: [PLUGIN_NAME],
    rules: {
        [`${PLUGIN_NAME}/require-file-header`]: ['warn', { framework: 'vue' }],
        [`${PLUGIN_NAME}/no-deprecated-import`]: 'warn',
    },
};
plugin.configs['strict-vue'] = {
    plugins: [PLUGIN_NAME],
    rules: {
        [`${PLUGIN_NAME}/require-file-header`]: ['error', { framework: 'vue' }],
        [`${PLUGIN_NAME}/no-deprecated-import`]: 'error',
    },
};
plugin.configs['recommended-react'] = {
    plugins: [PLUGIN_NAME],
    rules: {
        [`${PLUGIN_NAME}/require-file-header`]: ['warn', { framework: 'react' }],
        [`${PLUGIN_NAME}/no-deprecated-import`]: 'warn',
    },
};
plugin.configs['strict-react'] = {
    plugins: [PLUGIN_NAME],
    rules: {
        [`${PLUGIN_NAME}/require-file-header`]: ['error', { framework: 'react' }],
        [`${PLUGIN_NAME}/no-deprecated-import`]: 'error',
    },
};
plugin.configs['recommended-universal'] = {
    plugins: [PLUGIN_NAME],
    rules: {
        [`${PLUGIN_NAME}/require-file-header`]: ['warn', { framework: 'universal' }],
        [`${PLUGIN_NAME}/no-deprecated-import`]: 'warn',
    },
};
plugin.configs['strict-universal'] = {
    plugins: [PLUGIN_NAME],
    rules: {
        [`${PLUGIN_NAME}/require-file-header`]: ['error', { framework: 'universal' }],
        [`${PLUGIN_NAME}/no-deprecated-import`]: 'error',
    },
};

// ── ESLint 9/10：flat config 预设（eslint.config.js 直接 spread）──────────
plugin.configs['flat/recommended'] = createFlatConfig('warn', 'warn');
plugin.configs['flat/strict'] = createFlatConfig('error', 'error');
plugin.configs['flat/recommended-vue'] = createFlatConfig(['warn', { framework: 'vue' }], 'warn');
plugin.configs['flat/strict-vue'] = createFlatConfig(['error', { framework: 'vue' }], 'error');
plugin.configs['flat/recommended-react'] = createFlatConfig(['warn', { framework: 'react' }], 'warn');
plugin.configs['flat/strict-react'] = createFlatConfig(['error', { framework: 'react' }], 'error');
plugin.configs['flat/recommended-universal'] = createFlatConfig(['warn', { framework: 'universal' }], 'warn');
plugin.configs['flat/strict-universal'] = createFlatConfig(['error', { framework: 'universal' }], 'error');

module.exports = plugin;
