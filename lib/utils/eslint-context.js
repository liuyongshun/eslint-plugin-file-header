'use strict';

/**
 * ESLint 7–8 使用 context.getFilename() / context.getSourceCode()；
 * ESLint 9 起标记为 deprecated；ESLint 10 已移除，改为 context.filename / context.sourceCode。
 * 此处做兼容封装，避免在规则内散落版本判断。
 */

/** @param {import('eslint').Rule.RuleContext} context */
function getFilename(context) {
    if (context.filename !== undefined) return context.filename;
    if (typeof context.getFilename === 'function') return context.getFilename();
    return '';
}

/** @param {import('eslint').Rule.RuleContext} context */
function getSourceCode(context) {
    if (context.sourceCode !== undefined) return context.sourceCode;
    if (typeof context.getSourceCode === 'function') return context.getSourceCode();
    throw new Error('Unable to get SourceCode from ESLint context');
}

module.exports = { getFilename, getSourceCode };
