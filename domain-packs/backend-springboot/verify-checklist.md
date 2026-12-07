# 后端验收门禁（Spring Boot）

## 1. 必跑自动化命令
- 编译校验：`./gradlew compileKotlin`（或 `./gradlew compileJava` / `mvn test-compile`）
- 单元/集成测试：`./gradlew test`（针对受影响模块优先定向跑单测，关键改动跑全量）

## 2. 架构与安全核查项
- [ ] Controller 无业务逻辑下沉遗漏，入参已使用强类型 DTO + `@Valid`
- [ ] 所有新增/修改查询均带租户/权限边界条件，无硬编码兜底身份
- [ ] 若含数据库迁移：版本号单线递增、未改历史文件、仅向前兼容（无 DROP/RENAME）、已写表/列注释
- [ ] 外部依赖失败路径已校验：无伪造假数据，事务回滚或幂等补偿清晰
- [ ] 接口请求/响应字段与 `contract.md` 完全一致

## 3. 高风险人工必审触发器（命中须在 `verify.md` 标 `[!]`）
- 鉴权 / 拦截器 / 权限与多租户逻辑变更
- 数据库迁移脚本（`db/migration/`）或核心主表索引/事务边界变更
- 支付 / 计费 / 配额 / 第三方回调 Webhook
- 公共基类（`BaseController` / `BaseService` / `application*.yml`）
