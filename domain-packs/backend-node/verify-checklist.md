# 后端验收门禁（Node.js / TypeScript）

## 1. 必跑自动化命令
- 类型校验：`npm run typecheck`（或 `npx tsc --noEmit`）
- 构建校验：`npm run build`
- 单元/接口测试：`npm test`（注意含外部 DB 的大测试套件优先定向单文件运行）

## 2. AI 八大防雷与后端专项核查
- [ ] **契约与类型**：无新增 `any` / `@ts-ignore`，所有入口具运行时 Schema 校验，响应字段对齐 `contract.md`
- [ ] **安全与隔离**：所有读写带租户/权限守卫（防 BOLA），无硬编码默认身份，日志无密钥/Token 明文
- [ ] **性能与异步**：无循环内 N+1、GET 接口无混写、无裸 Promise 漏 `await`、外部调用带超时且不在 DB 事务内
- [ ] **数据库与迁移**：未改历史迁移、Expand-Only（旧后端 + 新表结构可跑）、表/列注释齐全、无 SQL `NULL` 陷阱
- [ ] **日志与测试**：遵循程序异常 error / 业务拒绝 warn 两轴定级；跨端接口已本地实测打通并留存响应证据

## 3. 高风险人工必审与独立复核触发器（命中须标 `[!]` 并触发 `workflow-audit`）
- 鉴权中间件 / Guard / Token 与多租户隔离逻辑
- `prisma/migrations/` / `drizzle/` 迁移文件、事务边界或跨端统计口径
- 支付 / Webhook 验签 / 计费配额逻辑
- `package.json` 依赖变更或环境变量 Schema 变更
