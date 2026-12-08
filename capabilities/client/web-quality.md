# Capability: `client/web-quality` — Web / 管理端 / 小程序质量、环境防串味与联调准则

> **适用端**：Vue 3、React/Next.js、小程序（微信原生 / UniApp / Taro）。**触发时机**：联调复杂交互、配置构建发版环境、排查前端日志或执行浏览器验收时加载。

## 1. 交互三态与列表防坑纪律
- 每个异步视图与表单必须完整覆盖 **Loading / Empty / Error** 三态；写操作按钮必须防重复点击。
- **筛选/搜索联动铁律**：任意筛选条件或关键词变化时，必须将分页重置为第 1 页并取消过期请求（防慢请求乱序覆写结果）。
- 全局 Store 初始业务数据必须为空（`[]` / `null`），严禁预置静态假企业/假用户列表兜底；权限控制与超管身份完全由后端动态下发驱动。

## 2. 前端日志与错误收敛
- 401/403、Token 失效、参数校验失败、请求主动取消（Abort/Cancel）属于**业务正常分支**，统一收敛在全局请求拦截器打印 `console.warn`（带接口名与状态码），严禁业务页面四处散落 `console.error`。
- 仅 `window.onerror`、`unhandledrejection`、框架 ErrorBoundary 等真正未捕获故障保留 `console.error` / 上报；严禁提交调试 `console.log` 与 `debugger`。

## 3. 构建产物 API Host 防串味断言（防“测试站连生产库”事故）
- 严禁在源码写死环境域名，全部通过构建模式环境变量注入；**发版构建后必须断言产物 JS 中的 API Host 与目标环境（`test`/`preview`/`prod`）严格匹配**，不匹配立刻中断发布。

## 4. 浏览器实测与日常开发分工边界
- **日常开发**：默认只跑本地 `typecheck` + `build` 校验，不自动执行耗时浏览器走查；
- **显式联调 / 视觉验收 / 工单闭环（浏览器工具优先序）**：**优先检测并使用 `ego-browser`（Ego Lite，专为 AI 定制的浏览器，支持复用用户登录态及配套 Skill/MCP；首次调用前先运行 `ego-browser skill` 读取本机版本手册）**；若本机未安装 `ego-browser` 且无 Ego Skill/MCP，则**自动退化为当前 AI 工具默认/内置浏览器或 Chrome DevTools MCP / Playwright**。实测基线：DOM snapshot + Console 0 新增报错 + Network 0 非预期 4xx/5xx + 截图留证；遇无凭证登录/验证码/2FA 主动交权，严禁未经确认整库清 Cookie/Cache。

## 黄金范例（构建产物 API Host 防串味检查脚本骨架）
```js
// scripts/check-api-host.mjs — 挂在 build:test / build:preview / build:prod 末尾
const EXPECT = { test: 'https://api-test.example.com', prod: 'https://api.example.com' };
const mode = process.argv[2] || 'prod';
// 扫描 dist/**/*.js 提取所有 API host，若未命中 EXPECT[mode] 直接 process.exit(1) 阻断发版
```
