'use strict';

const { RuleTester } = require('eslint');

const eslintMajor = parseInt(require('eslint/package.json').version.split('.')[0], 10);

/**
 * 创建兼容 ESLint 7–10 的 RuleTester。
 * - ESLint 8 及以下：使用 parser / parserOptions（eslintrc 风格）
 * - ESLint 9+：使用 languageOptions（flat config 风格）
 *
 * @param {object} [options]
 * @param {string} [options.parser] vue-eslint-parser 等解析器路径
 * @param {object} [options.parserOptions]
 */
function createRuleTester(options = {}) {
    const { parser, parserOptions = {} } = options;

    if (eslintMajor >= 9) {
        const languageOptions = {
            ecmaVersion: 2020,
            sourceType: 'module',
            ...parserOptions,
        };
        if (parser) {
            languageOptions.parser = require(parser);
        }
        return new RuleTester({ languageOptions });
    }

    return new RuleTester({
        parser,
        parserOptions: {
            ecmaVersion: 2020,
            sourceType: 'module',
            ...parserOptions,
        },
    });
}

module.exports = { createRuleTester, eslintMajor };
