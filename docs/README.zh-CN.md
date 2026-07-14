# eslint-plugin-ai-context-header

> 📖 [English](../README.md)

面向 Vue 2/3 / React / TypeScript / JavaScript 项目的 ESLint 插件，用于强制文件头部使用结构化注释。

支持的文件扩展名：`.vue`、`.ts`、`.js`、`.tsx`、`.jsx`。

通过在文件顶部要求标准化的标注字段，让 AI 工具和开发者无需阅读实现代码，即可快速了解文件的**职责、平台约束、状态依赖、异步边界和副作用**。

---

## 设计动机

在 AI 辅助开发中，上下文窗口是有限的。IDE 和 AI 工具会优先读取文件开头的内容。结构化的文件头注释能以最低成本传递最关键的约束信息，有效替代容易过时的设计文档。

---

## 安装

```bash
npm install --save-dev eslint-plugin-ai-context-header
```

---

## 快速配置

### ESLint 9 / 10（`eslint.config.js`，flat config）— 推荐

ESLint 9 默认使用 flat config；ESLint 10 已完全移除 `.eslintrc`。请使用内置的 `flat/*` 预设：

```js
// eslint.config.js
import aiContextHeader from 'eslint-plugin-ai-context-header';

export default [
  aiContextHeader.configs['flat/recommended-vue'],
  // 或：aiContextHeader.configs['flat/recommended-react']
  // 或：aiContextHeader.configs['flat/recommended-universal']
];
```

手动 flat config：

```js
import aiContextHeader from 'eslint-plugin-ai-context-header';

export default [
  {
    plugins: { 'ai-context-header': aiContextHeader },
    rules: {
      'ai-context-header/require-file-header': ['warn', { framework: 'vue' }],
      'ai-context-header/no-deprecated-import': 'warn',
    },
  },
];
```

**Vue `.vue` 文件**需要在 ESLint 配置中引入 `vue-eslint-parser`：

```js
import aiContextHeader from 'eslint-plugin-ai-context-header';
import vueParser from 'vue-eslint-parser';

export default [
  {
    files: ['**/*.vue'],
    languageOptions: {
      parser: vueParser,
      parserOptions: { ecmaVersion: 'latest', sourceType: 'module' },
    },
    ...aiContextHeader.configs['flat/recommended-vue'],
  },
  {
    files: ['**/*.{js,ts,tsx,jsx}'],
    ...aiContextHeader.configs['flat/recommended-vue'],
  },
];
```

> **兼容性：** ESLint `^7 || ^8 || ^9 || ^10`。ESLint 10 要求 Node.js `^20.19.0 || ^22.13.0 || >=24`（插件本身在旧版 ESLint 下可在 Node 14+ 运行）。

### Vue 项目 — 仅 ESLint 7 / 8（`.eslintrc.cjs`）

```js
module.exports = {
  plugins: ['ai-context-header'],

  // 方案 A：使用预设（warn 级别，适合渐进接入）
  extends: ['plugin:ai-context-header/recommended-vue'],

  // 方案 B：手动配置
  rules: {
    'ai-context-header/require-file-header': ['warn', { framework: 'vue' }],
  },
};
```

### React 项目 — 仅 ESLint 7 / 8（`.eslintrc.cjs`）

```js
module.exports = {
  plugins: ['ai-context-header'],

  extends: ['plugin:ai-context-header/recommended-react'],
};
```

### Monorepo（Vue + React）— 仅 ESLint 7 / 8

```js
module.exports = {
  plugins: ['ai-context-header'],

  extends: ['plugin:ai-context-header/recommended-universal'],
};
```

### 可用预设

所有预设均包含 `require-file-header` 和 `no-deprecated-import` 两条规则。

**Legacy 预设**（`.eslintrc`，ESLint 7–8；ESLint 9 配合 `@eslint/eslintrc` FlatCompat）：

| 预设 | 框架 | 级别 | 说明 |
|---|---|---|---|
| `plugin:ai-context-header/recommended` | Vue | warn | 向后兼容别名，等同于 `recommended-vue` |
| `plugin:ai-context-header/strict` | Vue | error | 向后兼容别名，等同于 `strict-vue` |
| `plugin:ai-context-header/recommended-vue` | Vue | warn | Vue 显式预设 |
| `plugin:ai-context-header/strict-vue` | Vue | error | Vue 显式预设 |
| `plugin:ai-context-header/recommended-react` | React | warn | React 预设 |
| `plugin:ai-context-header/strict-react` | React | error | React 预设 |
| `plugin:ai-context-header/recommended-universal` | Vue + React | warn | Monorepo 预设 |
| `plugin:ai-context-header/strict-universal` | Vue + React | error | Monorepo 预设 |

**Flat 预设**（`eslint.config.js`，ESLint 9–10）：

| 配置键 | 框架 | 级别 |
|---|---|---|
| `configs['flat/recommended']` | Vue | warn |
| `configs['flat/strict']` | Vue | error |
| `configs['flat/recommended-vue']` | Vue | warn |
| `configs['flat/strict-vue']` | Vue | error |
| `configs['flat/recommended-react']` | React | warn |
| `configs['flat/strict-react']` | React | error |
| `configs['flat/recommended-universal']` | Vue + React | warn |
| `configs['flat/strict-universal']` | Vue + React | error |

---

## 字段说明

### `@type`（必填）

声明文件的职责类型。这是最重要的字段，用于告知 AI 工具和开发者设计意图及适用规则。

| 值 | 框架 | 说明 |
|---|---|---|
| `page` | Vue / React | 路由级页面组件，负责数据编排和页面布局 |
| `component` | Vue / React | 可复用 UI 组件，不直接负责路由或数据获取 |
| `composable` | Vue | 基于 Vue Composition API 的逻辑复用单元 |
| `hook` | React | React 自定义 Hook，封装可复用的状态和副作用逻辑 |
| `api` | 通用 | 后端通信的请求封装函数 |
| `util` | 通用 | 无副作用的纯工具函数 |
| `store` | 通用 | 全局状态管理模块（Pinia / Vuex / Zustand / Redux 等） |

---

### `@platform`（page / component 必填）

声明目标平台，帮助 AI 判断可用 API、样式方案和兼容性约束。

| 值 | 说明 |
|---|---|
| `wap` | 移动端 H5 |
| `pc` | 桌面端 Web |
| `miniapp` | 小程序（微信 / 支付宝等） |
| `all` | 跨平台兼容 |
| `web` | 通用 Web（React 项目常见） |
| `mobile` | 移动端（React Native 等） |

```html
<!-- 单平台 -->
<!--
  @type: page
  @platform: wap
-->

<!-- 多平台：使用逗号分隔，不要用 |（字段值中的 | 会触发 unfilledField） -->
<!--
  @type: component
  @platform: wap, pc
-->
```

---

### `@scope`（component 必填）

声明组件的使用范围，帮助 AI 在重构前评估影响半径。

| 值 | 说明 |
|---|---|
| `internal` | 仅在当前模块内使用，可自由重构 |
| `shared` | 跨模块共享，变更需通知使用方 |
| `global` | 全项目使用，变更需格外谨慎 |

---

### `@props`（component 必填）

声明组件对外暴露的关键 props。无 props 时填写 `none`。

```js
@props: title, visible, modelValue
@props: none
```

---

### `@emits`（component 必填）

声明组件对外抛出的关键事件 / 回调。没有时填写 `none`。

```js
// Vue
@emits: update:modelValue, click, share

// React（回调 props）
@emits: onClick, onChange

@emits: none
```

---

### `@route`（page 必填）

声明页面路由路径，帮助 AI 理解页面在应用中的位置，辅助路由分析和导航逻辑生成。

```js
// 静态路由
@route: /user/profile

// 动态路由
@route: /article/:id

// 嵌套路由
@route: /dashboard/settings/account
```

---

### `@state`（page / component / composable / hook / store 必填）

声明文件依赖的外部状态来源，帮助 AI 构建依赖图，在重构 store 或状态逻辑时快速定位受影响文件。

| 示例值 | 说明 |
|---|---|
| `props-only` | 无外部状态，数据全部来自 props（适合组件） |
| `none` | 无状态依赖（适合纯工具函数） |
| `userStore` | 依赖名为 `userStore` 的状态模块 |
| `userStore, settingsStore` | 依赖多个状态模块，逗号分隔 |

---

### `@async`（page / composable / hook / api 必填）

声明文件是否包含异步操作，并列出关键异步函数名，帮助 AI 确定错误处理、加载状态和测试 mock 的范围。

| 示例值 | 说明 |
|---|---|
| `true` | 包含异步操作（不列举具体函数） |
| `false` | 无异步操作 |
| `getUserInfo, updateProfile` | 列出关键异步函数名 |

---

### `@sideEffect`（page / component / composable / hook / api 必填）

声明文件产生的副作用。这是 AI 最有价值的字段之一——副作用难以从代码结构推断，一行标注即可避免重构时误伤。

| 示例值 | 说明 |
|---|---|
| `none` | 无副作用（鼓励明确写出） |
| `localStorage` | 读写本地存储 |
| `cookie` | 读写 Cookie |
| `analytics` | 触发埋点 / 统计事件 |
| `localStorage, analytics` | 多个副作用，逗号分隔 |
| `modifies global CSS variables` | 自由描述副作用 |

---

### `@description`（所有类型必填）

简要描述文件功能。当文件名无法充分表达意图时尤其重要。

```js
// 好的示例：揭示非显而易见的实现细节
@description: Manages paginated list scroll-loading with debounce and reset support

// 冗余示例：仅重复文件名，没有额外价值
@description: User list component
```

---

### `@deprecated`（可选）

标记文件已废弃并说明替代方案。插件会在两处自动告警：
1. 编辑废弃文件本身时（在头注释处告警）
2. 其他文件 import 该废弃文件时（在 import 语句处告警）

```js
/*
 * @type: util
 * @description: Legacy date formatter
 * @deprecated: Use ./dateFormat instead — supports i18n
 */
```

---

## 注释模板

`.ts` / `.js` / `.tsx` / `.jsx` 文件使用 `/*`（单星号块注释），`.vue` 文件使用 `<!-- -->`。这样可避免与 JSDoc 插件冲突，同时仍能被规则解析。

`--fix` 插入新头注释时，每个字段都会包含 `[...]` 形式的**行内提示**，说明应填写什么值。填入实际值后删除方括号，方便人类和 AI 工具正确补全。

### Vue：`page` 类型（`.vue`）

```html
<!--
  @type: page
  @description: [one-line summary of this page's purpose]
  @platform: [wap | pc | miniapp | all — target runtime platform]
  @route: [route path, e.g. /user/profile or /article/:id]
  @state: [store names this page reads/writes, e.g. userStore — or "none"]
  @async: [key async function names — or true/false]
  @sideEffect: [side effects: localStorage | cookie | analytics | none]
-->
```

### Vue：`component` 类型（`.vue`）

```html
<!--
  @type: component
  @description: [one-line summary of this component's purpose]
  @platform: [wap | pc | miniapp | all — target runtime platform]
  @scope: [internal — local only | shared — cross-module | global — project-wide]
  @state: [store names this component depends on — or "props-only" / "none"]
  @props: [key prop names, e.g. title, visible — or "none"]
  @emits: [event names, e.g. update:modelValue, click — or "none"]
  @sideEffect: [side effects: localStorage | cookie | analytics | none]
-->
```

### Vue：`composable` 类型（`.ts`）

```js
/*
 * @type: composable
 * @description: [one-line summary of what this composable encapsulates]
 * @state: [store names this composable reads/writes — or "none"]
 * @async: [key async function names — or true/false]
 * @sideEffect: [side effects: localStorage | cookie | analytics | none]
 */
```

### React：`page` 类型（`.tsx`）

```js
/*
 * @type: page
 * @description: [one-line summary of this page's purpose]
 * @platform: [web | mobile | all — target runtime platform]
 * @route: [route path, e.g. /user/profile or /article/:id]
 * @state: [store/hook names this page depends on — or "none"]
 * @async: [key async function names — or true/false]
 * @sideEffect: [side effects: localStorage | cookie | analytics | none]
 */
```

### React：`component` 类型（`.tsx`）

```js
/*
 * @type: component
 * @description: [one-line summary of this component's purpose]
 * @platform: [web | mobile | all — target runtime platform]
 * @scope: [internal — local only | shared — cross-module | global — project-wide]
 * @state: [store/hook names this component depends on — or "props-only" / "none"]
 * @props: [key prop names, e.g. title, visible — or "none"]
 * @emits: [callback/event props, e.g. onClick, onChange — or "none"]
 * @sideEffect: [side effects: localStorage | cookie | analytics | none]
 */
```

### React：`hook` 类型（`.ts`）

```js
/*
 * @type: hook
 * @description: [one-line summary of what this hook encapsulates]
 * @state: [store names this hook reads/writes — or "none"]
 * @async: [key async function names — or true/false]
 * @sideEffect: [side effects: localStorage | cookie | analytics | none]
 */
```

### 通用：`api` 类型（`.ts`）

```js
/*
 * @type: api
 * @description: [one-line summary of what API endpoints this file wraps]
 * @async: true
 * @sideEffect: [side effects: cache | analytics | none]
 */
```

### 通用：`util` 类型（`.ts`）

```js
/*
 * @type: util
 * @description: [one-line summary of the utility functions in this file]
 */
```

### 通用：`store` 类型（`.ts`）

```js
/*
 * @type: store
 * @description: [one-line summary of what state this module manages]
 * @state: [brief description of the core state shape or key properties]
 */
```

---

## 默认必填字段

### Vue（`framework: 'vue'`，默认）

| type | 必填字段 |
|---|---|
| page | @description, @platform, @route, @state, @async, @sideEffect |
| component | @description, @platform, @scope, @state, @props, @emits, @sideEffect |
| composable | @description, @state, @async, @sideEffect |
| api | @description, @async, @sideEffect |
| util | @description |
| store | @description, @state |

### React（`framework: 'react'`）

| type | 必填字段 |
|---|---|
| page | @description, @platform, @route, @state, @async, @sideEffect |
| component | @description, @platform, @scope, @state, @props, @emits, @sideEffect |
| hook | @description, @state, @async, @sideEffect |
| api | @description, @async, @sideEffect |
| util | @description |
| store | @description, @state |

> React 模式下 `composable` 不是合法类型；Vue 模式下 `hook` 不是合法类型。
> Universal 模式（`framework: 'universal'`）支持两个框架的全部类型。

---

## 规则行为摘要

`require-file-header` 会报告以下消息类型：

| 消息 | 触发条件 |
|---|---|
| `missingHeader` | 文件顶部没有头注释块 |
| `missingType` | 有头注释但缺少 `@type`，或仍是占位符（如 `page \| component`） |
| `invalidType` | `@type` 值不在 `validTypes` 中 |
| `missingField` | 已声明的 `@type` 缺少必填字段 |
| `unfilledField` | 必填字段存在但值仍含 `\|`（模板占位符未替换） |
| `deprecatedFile` | 头注释包含 `@deprecated`（仅警告，字段校验继续进行） |

> **注意：** 字段**值**中的 `\|` 会被视为未填写的占位符。多个值请用逗号分隔（如 `@platform: wap, pc`），不要用管道符。管道符仅出现在 `--fix` 模板提示中，如 `[wap \| pc \| all]`。

---

## 废弃文件检测

插件提供两条互补的废弃检测规则，**所有预设默认启用**。

### 文件级：编辑废弃文件时告警

```js
/*
 * @type: util
 * @description: Legacy date formatter
 * @deprecated: Use ./dateFormat instead
 */
export function formatDate() {}
// ↑ ESLint 警告：This file is marked as deprecated: Use ./dateFormat instead
```

### Import 级：import 废弃文件时告警

```ts
import { formatDate } from './oldFormat';
//                         ^^^^^^^^^^^
// ESLint 警告：The imported file "./oldFormat" is deprecated: Use ./dateFormat instead
```

> `no-deprecated-import` 仅处理以 `./` 或 `../` 开头的相对路径 import。
> node_modules 和路径别名（如 `@/`）会自动忽略。

可独立控制规则级别：

```js
rules: {
  'ai-context-header/no-deprecated-import': 'error',
}
```

---

## 高级配置

### 完整选项参考

```js
rules: {
  'ai-context-header/require-file-header': ['warn', {
    // ① 目标框架 — 控制加载哪些默认类型和模板
    //    'vue'（默认）| 'react' | 'universal'
    //    完全自定义时可省略此字段（见下文）
    framework: 'vue',

    // ② 各类型必填字段（与框架默认配置浅合并）
    //    key   = 文件头中写的 @type 值
    //    value = 当 @type 匹配时 MUST 存在的字段列表
    //    空数组 [] 表示"仅要求 @type，不强制其他字段"
    typeFieldMap: {
      service: ['@description', '@async', '@sideEffect'],
    },

    // ③ 各类型 --fix 模板（与框架默认模板浅合并）
    //    文件完全没有头注释且执行 ESLint --fix 时使用
    //    在 [...] 中嵌入行内提示，方便 AI 无需额外上下文即可填写
    templates: {
      service: `/*\n * @type: service\n * @description: [one-line summary]\n * @async: [true/false]\n * @sideEffect: [none | ...]\n */\n`,
    },

    // ④ 允许的 @type 值列表，默认为 typeFieldMap 的所有 key
    //    写出不在列表中的 @type 会触发 invalidType 错误
    //    设为 [] 则允许任意 @type（完全禁用类型校验）
    validTypes: ['page', 'component', 'service'],

    // ⑤ 为 true 时，头注释中没有 @type 的文件静默跳过
    //    适合存量项目渐进接入
    ignoreIfNoType: false,

    // ⑥ 各缺失字段在 ESLint 报错中附带的提示文案
    //    标准字段（@description、@state 等）已有内置提示
    //    在此为 typeFieldMap 中的自定义字段添加提示
    //    与内置提示浅合并，用户配置优先
    fieldHints: {
      '@method': 'HTTP method: GET | POST | PUT | DELETE | PATCH.',
      '@path':   'Route path this handler is mounted at, e.g. /api/users/:id.',
      '@env':    'Required environment variables, e.g. DB_URL, REDIS_HOST.',
    },
  }]
}
```

---

### `typeFieldMap` 的工作原理

**重要：** `typeFieldMap` 的 key 是**校验器**，不是**文件分类器**。

插件**不会**根据文件名或目录路径自动推断文件类型，而是：

1. 开发者在文件头手动写入 `@type: router`（或通过 `--fix` 插入）
2. 插件读取 `@type` 值，查找 `typeFieldMap['router']`，检查所列字段是否齐全

```
文件有 @type: router  →  插件检查 @description、@method、@path 是否存在
文件有 @type: service →  插件检查 @description、@async、@sideEffect 是否存在
文件有 @type: unknown →  插件报告 invalidType 错误（不在 validTypes 中）
```

`typeFieldMap` 回答的是：**"文件声明自己是 X 时，必须有哪些字段？"**

它**不**回答：**"哪些文件是 X？"**

---

### 模式 1 — 扩展内置类型

在框架预设基础上添加自定义类型。适合大部分文件符合内置类型、只有少数特殊分类的场景。

```js
// eslint.config.js
export default [
  {
    plugins: { 'ai-context-header': aiContextHeader },
    rules: {
      'ai-context-header/require-file-header': ['warn', {
        framework: 'vue',
        // 与 Vue 默认合并；添加 'service' 而不移除 'page'、'composable' 等
        typeFieldMap: {
          service: ['@description', '@async', '@sideEffect'],
        },
        templates: {
          service: `/*\n * @type: service\n * @description: [one-line summary]\n * @async: [true/false]\n * @sideEffect: [none | cache | analytics]\n */\n`,
        },
      }],
    },
  },
];
```

---

### 模式 2 — 按目录强制类型（Node.js / 自定义项目推荐）

使用 ESLint 的 `files` glob 为不同目录应用不同规则配置。这是让 `--fix` 自动插入正确模板的正确方式。

```js
// eslint.config.js
export default [
  // 路由处理器：src/router/**
  {
    files: ['src/router/**/*.js'],
    plugins: { 'ai-context-header': aiContextHeader },
    rules: {
      'ai-context-header/require-file-header': ['warn', {
        validTypes: ['router'],
        typeFieldMap: {
          router: ['@description', '@method', '@path'],
        },
        templates: {
          router: `/*\n * @type: router\n * @description: [one-line summary]\n * @method: [GET | POST | PUT | DELETE]\n * @path: [route path, e.g. /api/users/:id]\n */\n`,
        },
      }],
    },
  },

  // 中间件：src/middleware/**
  {
    files: ['src/middleware/**/*.js'],
    plugins: { 'ai-context-header': aiContextHeader },
    rules: {
      'ai-context-header/require-file-header': ['warn', {
        validTypes: ['middleware'],
        typeFieldMap: {
          middleware: ['@description', '@sideEffect'],
        },
        templates: {
          middleware: `/*\n * @type: middleware\n * @description: [one-line summary]\n * @sideEffect: [none | localStorage | analytics]\n */\n`,
        },
      }],
    },
  },

  // 脚本：scripts/**
  {
    files: ['scripts/**/*.js'],
    plugins: { 'ai-context-header': aiContextHeader },
    rules: {
      'ai-context-header/require-file-header': ['warn', {
        validTypes: ['script'],
        typeFieldMap: {
          script: ['@description'],
        },
        templates: {
          script: `/*\n * @type: script\n * @description: [one-line summary of what this script does]\n */\n`,
        },
      }],
    },
  },
];
```

此配置下：
- 对 `src/router/userRouter.js` 执行 `--fix` 会自动插入 `router` 模板
- 在 router 文件中写 `@type: middleware` 会触发 `invalidType` 错误
- 每个目录有各自强制的契约

---

### 模式 3 — 完全自定义类型体系

通过提供完整的 `typeFieldMap` 和匹配的 `validTypes` 替换内置类型列表。自定义项与框架默认**浅合并**——若只想用自己的类型，请显式设置 `validTypes` 并覆盖不需要的内置类型：

```js
rules: {
  'ai-context-header/require-file-header': ['warn', {
    // 省略时 framework 默认为 'vue'；只传入你需要的类型
    validTypes: ['controller', 'service', 'repository', 'model', 'config'],
    typeFieldMap: {
      controller: ['@description', '@async', '@sideEffect'],
      service:    ['@description', '@async'],
      repository: ['@description'],
      model:      ['@description'],
      config:     ['@description'],
    },
  }],
}
```

> 除非通过 `validTypes` 限制，否则 `page` / `composable` 等内置类型仍保留在合并后的 map 中。用 `validTypes` 作为白名单来只强制你的类型体系。

---

### 模式 4 — 仅强制头注释存在（不校验字段）

适合只想让每个文件有注释块、不强制具体字段的场景。

```js
rules: {
  'ai-context-header/require-file-header': ['warn', {
    typeFieldMap: {},     // 任何类型都不强制字段
    validTypes: [],       // 接受任意 @type
    ignoreIfNoType: true, // 没有 @type 的文件静默跳过
  }],
}
```

---

### 模式 5 — 部分严格（部分类型严格，部分宽松）

```js
rules: {
  'ai-context-header/require-file-header': ['warn', {
    typeFieldMap: {
      page:    ['@description', '@route', '@state'],  // 严格
      service: ['@description'],                      // 最简
      legacy:  [],                                    // 仅要求 @type 存在
    },
  }],
}
```

---

### 模式 6 — 存量项目渐进接入

```js
// 阶段 1：仅 warn；没有 @type 的文件完全跳过
rules: {
  'ai-context-header/require-file-header': ['warn', {
    framework: 'vue',
    ignoreIfNoType: true,
  }],
}

// 阶段 2：通过 pre-commit hook 仅对新/修改文件强制（如 lint-staged 对暂存文件执行 eslint --fix）

// 阶段 3：存量文件补全后，移除 ignoreIfNoType 并切换为 'error'
rules: {
  'ai-context-header/require-file-header': ['error', {
    framework: 'vue',
  }],
}
```

---

## AI 辅助工作流

本插件专为 AI 编程助手设计，推荐的头注释补全流程如下：

### 步骤 1 — 执行 `--fix` 插入模板

```bash
eslint src/router/userRouter.js --fix
```

插件会为每个字段插入带行内提示的模板：

```js
/*
 * @type: router
 * @description: [one-line summary of what this router handles]
 * @method: [HTTP method: GET | POST | PUT | DELETE | PATCH]
 * @path: [route path, e.g. /api/users/:id]
 */
```

### 步骤 2 — 让 AI 填写具体值

将带模板的文件交给 AI 工具，并说：

> "Fill in the file header. Replace each `[...]` placeholder with the actual value based on the code below."

AI 可直接从文件中的行内提示读取说明，无需额外文档，token 成本最低。

### 步骤 3 — 用 ESLint 验证

```bash
eslint src/router/userRouter.js
```

若任何字段仍含 `[...]` 或 `|`（未替换的占位符），插件会报告 `unfilledField` 错误。

---

### 内置字段提示（显示在 ESLint 报错中）

必填字段缺失时，报错信息会附带填写说明：

```
[@type: composable] Missing required field: @state. Store/hook names this file depends on (e.g. userStore), or "none" if stateless.
```

| 字段 | 内置提示 |
|---|---|
| `@description` | Write a one-line summary of what this file does. |
| `@platform` | Target runtime: wap \| pc \| miniapp \| all (Vue) or web \| mobile \| all (React). |
| `@scope` | Usage range: internal (this module only) \| shared (cross-module) \| global (project-wide). |
| `@route` | Route path this page is mounted at, e.g. /user/profile or /article/:id. |
| `@state` | Store/hook names this file depends on (e.g. userStore), or "none" if stateless. |
| `@async` | List key async function names, or just true/false. |
| `@sideEffect` | Describe side effects: localStorage \| cookie \| analytics \| none. |

**自定义字段**可通过 `fieldHints` 选项添加提示：

```js
'ai-context-header/require-file-header': ['warn', {
  typeFieldMap: {
    router: ['@description', '@method', '@path'],
  },
  fieldHints: {
    '@method': 'HTTP method: GET | POST | PUT | DELETE | PATCH.',
    '@path':   'Route path this handler is mounted at, e.g. /api/users/:id.',
  },
}]
```

自定义字段带提示的报错示例：
```
[@type: router] Missing required field: @method. HTTP method: GET | POST | PUT | DELETE | PATCH.
```

---

## 渐进接入策略

1. **阶段 1** — `warn` 级别 + `ignoreIfNoType: true`：仅报告有注释块但缺少必填字段的文件
2. **阶段 2** — 通过 pre-commit hook（如 `lint-staged` + `eslint --fix`）仅对新文件强制
3. **阶段 3** — 存量文件补全后，移除 `ignoreIfNoType` 并切换为 `error` 级别

各阶段的示例配置见高级配置中的**模式 6**。

---

## 本地开发

```bash
# 在插件目录
npm link

# 在你的项目目录
npm link eslint-plugin-ai-context-header
```

## 运行测试

```bash
npm test
```
