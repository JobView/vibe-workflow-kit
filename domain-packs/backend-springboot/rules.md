# 后端垂直规范（Spring Boot / Kotlin / Java）

> **篇幅预算**：≤ 120 行。改后端代码前必须加载本文件；项目定制条款追加至第 6 节。

## 1. 分层与强类型契约
- **Controller 保持轻薄**：只做 `@Valid @RequestBody` 强类型校验、上下文提取与统一响应包装；业务编排、事务与外部调用一律下沉 Service 层。
- **全生命周期禁动态 `Map<String, Any?>`**（入参、嵌套字段、QueryMap、出参均须强类型 DTO；仅第三方不可控 Webhook 须在 `contract.md` 显式登记豁免）。
- 严禁擅自引入新框架或替换现有 ORM / 序列化 / HTTP 客户端。

## 2. 安全、多租户与并发性能红线
- **多租户与防水平越权（BOLA/IDOR）**：所有业务 SQL / `QueryWrapper` 必带租户或归属过滤，严禁 `?: "default_id"` 硬编码兜底；上下文缺失明确抛 401/400 `BizException`。
- **性能铁律**：**严禁循环内 N+1 查库或 RPC**（必须先 Batch 预加载至 Map）；**GET 读接口严禁混入数据库写操作**；禁无界 `selectAll` 内存过滤，列表必须设分页上限。
- **事务与并发**：外部 HTTP/RPC 调用**严禁放进本地 `@Transactional` 内**，必须设连接/读超时与退避策略；金额/配额/状态抢占必用行锁（`FOR UPDATE`）或乐观锁 `version`；金额一律整数分或 `BigDecimal`（禁浮点）。

## 3. 数据库与迁移（Expand-Only 向前兼容）
- `snake_case` 命名、UTC `timestamptz`/`DATETIME`、`deleted_at` 单字段软删（唯一索引必兼容软删：PG 部分唯一索引 `WHERE deleted_at IS NULL` / MySQL 生成列；中间表禁“复合主键+软删”）。
- **迁移铁律**：先提交后部署、版本号全局单线递增、**已应用文件禁改任何字节**；只做加法（禁 `DROP` / `RENAME` / 收窄类型 / 改列语义），废弃走三步（新增双写 → 回填切读 → ≥2 版本评审 DROP）；表/列 `COMMENT` 随迁移入库；大表加索引必须 `CONCURRENTLY`。
- **SQL 空值防坑**：`col <> 'X'` 会滤掉 `NULL`（必须 `col IS NULL OR col <> 'X'`）；`NOT IN` 子查询必带 `IS NOT NULL`。

## 4. 两轴日志分级与容错
- **程序性异常**（代码缺陷/依赖失败/超时）→ `ERROR`（末尾必传异常对象保堆栈）；**业务正常分支**（参数校验/无权限/无结果/可自愈降级）→ `WARN`/`INFO`。
- 统一 SLF4J `{}` 占位符，严禁字符串拼接与 `StdOutImpl`；严禁空 `catch` 或在 `catch` 块伪造假数据；日志严禁打印密钥/Token/敏感 PII。

## 5. 测试与发布边界
- 拒绝只测 happy path 的伪测试，必测权限拒绝、异常回滚与幂等重放；跨端联调须后端先本地自测打通再交消费端。
- 日常仅本地编译校验，未经明确指令严禁远程部署或推送 `preview`/`prod` 分支。

## 6. 项目定制条款（按需补充，严控总长 ≤ 120 行）
- <!-- TODO: 补充本项目专属目录、基类、认证上下文与构建命令 -->
