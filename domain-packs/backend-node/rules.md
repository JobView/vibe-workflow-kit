# 后端垂直规范（Node.js / TypeScript）

> **篇幅预算**：≤ 120 行。改 Node.js 后端代码前必须加载本文件；项目定制条款追加至第 6 节。

## 1. 类型与强类型契约
- 严格通过 `strict` TypeScript 检查，**禁止 `as any` / `@ts-ignore` 强行消错**。
- 所有 HTTP / RPC / MQ 入口必做运行时 Schema 校验（复用既有 Zod / class-validator / TypeBox），禁信任裸 `req.body`/`req.query`；业务入出参严禁无契约 `Record<string, any>`（第三方 Webhook 须在 `contract.md` 显式豁免）。
- 严禁擅自新增 npm 依赖或混用两套 ORM / HTTP 客户端 / 日志库。

## 2. 安全、多租户与并发性能红线
- **多租户与防水平越权（BOLA/IDOR）**：所有 DB 读写必带租户/归属过滤，身份上下文缺失返回 401/403，严禁写死测试账号。
- **性能铁律**：**严禁循环内 `await` 逐条查库/调 RPC（N+1）**（必用 `in` 批量查询或受控并发）；**GET 读接口禁混写操作**；禁无界 `findMany()` 全表拉内存过滤。
- **异步与事务**：严禁 floating promise；外部 HTTP/SDK 调用**不放本地 DB 事务内**且必配超时与错误分支；金额用整数分或精确 `Decimal`（禁 JS 浮点直接算钱）；并发写使用事务锁或乐观锁 `version`。

## 3. 数据库与迁移（Expand-Only 向前兼容）
- `snake_case` 物理命名、`deleted_at` 单字段软删（唯一索引必兼容软删）、UTC 时间；迁移文件先提交后部署、禁改历史迁移；只做加法（禁直接删列/改名/收窄类型），废弃走三步；表/列 `COMMENT` 随迁移入库；警惕 SQL `NULL` 比较与 `NOT IN` 陷阱。

## 4. 两轴日志分级与容错
- 统一既有结构化日志器（Pino/Winston），禁业务代码裸 `console.log`；**程序性异常 → `error`（传 Error 对象本身而非 `JSON.stringify(err)`）**，**业务拒绝/可自愈降级 → `warn`/`info`**；严禁空 `catch`、伪造假数据或向客户端泄露内部堆栈与密钥。

## 5. 测试与发布边界
- 必补权限拒绝、异常回滚与幂等重放测试；跨端联调后端须先自测打通接口再交消费端；未经明确指令严禁远程部署或推主干分支。

## 6. 项目定制条款（按需补充，严控总长 ≤ 120 行）
- <!-- TODO: 补充包管理器（pnpm/npm/yarn）、ORM、启动与测试命令 -->
