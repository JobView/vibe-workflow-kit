# 前端垂直规范（React / Next.js + TypeScript）

> **篇幅预算**：≤ 120 行。改 React / Next.js 代码前必须加载本文件；项目定制条款追加至第 5 节。

## 1. 架构与状态边界
- 严格区分服务端状态（TanStack Query / Server Components）与客户端 UI 状态（Zustand / Context / local state），禁止在 `useEffect` 里滥发重复请求或产生竞态条件。
- Next.js 项目必须严守 Server Component 与 `'use client'` 边界：严禁把敏感服务端密钥、数据库逻辑泄漏到客户端包。
- 严禁擅自引入新状态库、新样式方案或重复 UI 组件库。

## 2. 类型、复用与组件纪律
- 严格通过 `tsc --noEmit`，禁止 `as any` / `@ts-ignore` 掩盖契约不匹配。
- 优先复用既有设计系统组件与 `hooks/`，改动共享组件前必须汇报影响页面清单并获批。
- 列表渲染必须提供稳定 `key`（禁止用数组下标作为可变列表的 `key`）。

## 3. 交互完整性与性能红线
- 每个数据视图与异步操作必须完整覆盖 Loading / Empty / Error 三态，表单提交防抖/防重复提交。
- 严禁在渲染周期内产生无限 re-render 或泄漏事件监听/定时器（`useEffect` 必须正确 cleanup）。

## 4. 工程纪律
- 请求统一通过项目既有 API 客户端层，严禁硬编码测试域名或写死身份 Token。

## 5. 项目定制条款（按需补充，严控总长 ≤ 120 行）
- <!-- TODO: 补充本项目目录约定、设计系统路径、包管理器与测试命令 -->
