# 后端验收门禁（Node.js / TypeScript）

## 1. 必跑自动化命令
- 类型校验：`npm run typecheck`（或 `npx tsc --noEmit`）
- 构建校验：`npm run build`
- 单元/接口测试：`npm test`（或 `pnpm test`）

## 2. 架构与安全核查项
- [ ] 无新增 `any` / `@ts-ignore` 绕过类型检查
- [ ] 所有新增/修改路由均具备运行时 Schema 校验与权限/租户守卫
- [ ] 外部 HTTP/SDK 调用均带超时与错误分支，无裸 Promise 漏 `await`
- [ ] 若涉及 DB 迁移：未改动历史迁移、仅向前兼容、未破坏存量数据
- [ ] 返回字段、错误码与 `contract.md` 严格一致

## 3. 高风险人工必审触发器（命中须在 `verify.md` 标 `[!]`）
- 鉴权中间件 / Guard / Token 与多租户隔离逻辑
- `prisma/migrations/` / `drizzle/` 迁移文件与事务边界
- 支付 / Webhook 验签 / 计费逻辑
- `package.json` 依赖变更或环境变量 Schema 变更
