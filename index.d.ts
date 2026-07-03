import type { Rule, Linter } from 'eslint';

/** 各 @type 值对应的必填字段映射 */
export type TypeFieldMap = Record<string, string[]>;

/** 各 @type 值对应的 --fix 插入模板 */
export type Templates = Record<string, string>;

/** 各字段在 missingField 报错中附带的说明文案 */
export type FieldHints = Record<string, string>;

/**
 * 目标框架类型：
 * - `'vue'`：Vue 2/3 项目，page/component 使用 HTML 注释（.vue 文件），其余使用 JSDoc
 * - `'react'`：React 项目，全部使用 JSDoc，`composable` 替换为 `hook`
 * - `'universal'`：单仓库同时包含 Vue 与 React 代码，类型集合为两者并集
 */
export type Framework = 'vue' | 'react' | 'universal';

/** require-file-header 规则的配置选项 */
export interface RuleOptions {
    /**
     * 目标框架，控制默认类型映射与 --fix 模板。
     * - `'vue'`（默认）：page / component / composable / api / util / store
     * - `'react'`：page / component / hook / api / util / store
     * - `'universal'`：以上全部类型
     * @default 'vue'
     */
    framework?: Framework;

    /**
     * 自定义各 @type 对应的必填字段，会与框架默认配置浅合并。
     * @example { page: ['@platform', '@route'] }
     */
    typeFieldMap?: TypeFieldMap;

    /**
     * 自定义各 @type 对应的 --fix 插入模板，会与框架默认模板浅合并。
     * Vue 文件类型使用 HTML 注释（`<!-- -->`），JS/TS/TSX/JSX 使用块注释（`/* */`）。
     */
    templates?: Templates;

    /**
     * 自定义字段在 `missingField` 报错中的提示文案。
     * 与内置 FIELD_HINTS 浅合并，用户配置优先。
     * @example { '@method': 'HTTP method: GET | POST | PUT | DELETE.' }
     */
    fieldHints?: FieldHints;

    /**
     * 限定合法的 @type 值列表；超出此列表则报 `invalidType` 错误。
     * 默认为当前框架 typeFieldMap 的所有 key。
     */
    validTypes?: string[];

    /**
     * 若文件头注释中不含 @type，跳过校验而非报错。
     * 适合存量项目渐进接入。
     * @default false
     */
    ignoreIfNoType?: boolean;
}

declare const plugin: {
    rules: {
        'require-file-header': Rule.RuleModule;
        /**
         * 禁止 import 带有 @deprecated 头注释的文件。
         * 仅处理相对路径 import（`./` 或 `../`），忽略 node_modules 和路径别名。
         */
        'no-deprecated-import': Rule.RuleModule;
    };
    configs: {
        /** warn 级别（Vue，向后兼容，.eslintrc）*/
        recommended: Linter.Config;
        /** error 级别（Vue，向后兼容，.eslintrc）*/
        strict: Linter.Config;
        /** warn 级别，Vue 显式预设（.eslintrc）*/
        'recommended-vue': Linter.Config;
        /** error 级别，Vue 显式预设（.eslintrc）*/
        'strict-vue': Linter.Config;
        /** warn 级别，React 预设（.eslintrc）*/
        'recommended-react': Linter.Config;
        /** error 级别，React 预设（.eslintrc）*/
        'strict-react': Linter.Config;
        /** warn 级别，Universal 预设（.eslintrc）*/
        'recommended-universal': Linter.Config;
        /** error 级别，Universal 预设（.eslintrc）*/
        'strict-universal': Linter.Config;
        /** flat config：warn（Vue 默认），ESLint 9/10 */
        'flat/recommended': Linter.Config;
        /** flat config：error，ESLint 9/10 */
        'flat/strict': Linter.Config;
        /** flat config：warn，Vue */
        'flat/recommended-vue': Linter.Config;
        'flat/strict-vue': Linter.Config;
        /** flat config：warn，React */
        'flat/recommended-react': Linter.Config;
        'flat/strict-react': Linter.Config;
        /** flat config：warn，Universal */
        'flat/recommended-universal': Linter.Config;
        'flat/strict-universal': Linter.Config;
    };
};

export = plugin;
