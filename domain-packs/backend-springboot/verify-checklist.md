# 后端验收门禁（Spring Boot）

## 1. 必跑自动化命令
- 编译校验：`./gradlew compileKotlin`（或 `./gradlew compileJava` / `mvn test-compile`）
- 单元/集成测试：`./gradlew test`（受影响模块定向跑单测，关键改动跑全量）

## 2. AI 八大防雷与后端专项核查
- [ ] **契约与分层**：Controller 轻薄，无动态 `Map<String, Any?>` 业务入出参，字段/错误码对齐 `contract.md`
- [ ] **安全与隔离**：所有读写均带租户/归属校验（防 BOLA），无硬编码兜底身份，无 SQL 注入与日志明文敏感信息
- [ ] **性能与并发**：无循环内 N+1 查库/RPC、GET 接口无混写、无 `selectAll` 内存过滤、并发写有锁或 `version`、外部调用不在 DB 事务内且带超时
- [ ] **数据库与 SQL**：迁移版本单线递增、未改历史文件、Expand-Only（旧后端 + 新表结构可跑）、表/列 `COMMENT` 齐全、无 `<>`/`NOT IN` 遇 `NULL` 陷阱
- [ ] **日志与容错**：遵循程序异常 ERROR（带堆栈）/ 业务拒绝 WARN 两轴定级，无静默 `catch` 与伪造假数据
- [ ] **测试与自测**：覆盖权限拒绝/异常回滚/幂等分支；跨端接口已本地实测打通并留存响应证据

## 3. 高风险人工必审与独立复核触发器（命中须标 `[!]` 并触发 `workflow-audit`）
- 鉴权 / 拦截器 / 多租户隔离与对象级权限改动
- 数据库迁移脚本（`db/migration/`）、事务边界或核心表索引变更
- 支付 / 计费 / 配额 / 第三方回调 Webhook / 跨端统计口径变更
- 公共基类（`BaseController` / `BaseService` / `application*.yml`）
