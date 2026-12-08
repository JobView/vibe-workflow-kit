# 前端垂直规范（React / Next.js + TypeScript）

> **篇幅预算**：≤ 120 行。前端通用质量与联调准则见能力卡：`client/web-quality`；标准目录树与黄金样板见 `patterns.md`；项目定制条款追加至末尾「项目定制条款」一节。

## 1. 架构、状态与强类型契约
- 严格区分服务端状态（TanStack Query / Server Components）与客户端 UI 状态（Zustand / Context / local state），禁在 `useEffect` 滥发重复请求或产生竞态。
- Next.js 严守 Server Component 与 `'use client'` 边界，严禁将服务端密钥或私密逻辑泄漏到客户端包。
- 严格通过 `tsc --noEmit`（禁 `as any` / `@ts-ignore`），API 统一走既有客户端层并强类型对齐 `contract.md`；Store 初始态严禁预置静态假数据兜底。

## 2. 公共组件边界与复用优先
- 优先复用既有设计系统组件与 `hooks/`，严禁擅自引入新状态/样式/UI 库；修改跨页共享组件或全局 Layout 前须列清影响页面并获批。
- 列表渲染必用稳定唯一 `key`（禁数组下标）；`useEffect` 副作用（监听/定时器/订阅）必须正确 cleanup，防无限 re-render。

## 3. 交互完整性与前端日志收敛
- 全覆盖 Loading / Empty / Error 三态与 ErrorBoundary，表单防连点，筛选变更重置页码至第 1 页。
- 401/403、请求取消、参数校验收敛在 API 拦截器打 `console.warn`，严禁业务组件乱打 `console.error` 或残留 `console.log`/`debugger`；仅全局 ErrorBoundary / `unhandledrejection` 保留 `error`。

## 4. 环境防串味与浏览器实测边界
- 严禁硬编码后端域名或测试 Token；发版构建前校验产物 API BaseURL 与目标环境一致。
- **日常开发默认仅本地 `tsc --noEmit` + `npm run build` 校验**；仅在明确要求联调验收/UI 排查时，**优先检测并使用 `ego-browser`（Ego Lite 及其 Skill/MCP，复用登录态；首次先跑 `ego-browser skill`）**，未安装则自动退化为默认/内置浏览器或 DevTools MCP / Playwright 实测（Console/Network/Hydration 0 报错 + 截图留证；遇登录/2FA 主动交权，禁整库清 Cookie）；未经明确指令严禁远程发布。

## 5. 项目定制条款（按需补充，严控总长 ≤ 120 行）
- <!-- TODO: 补充本项目目录约定、设计系统路径、包管理器与测试命令 -->
