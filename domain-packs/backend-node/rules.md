# 后端垂直规范（Node.js / TypeScript）

> **篇幅预算**：≤ 120 行。改 Node.js 后端代码前必须加载本文件；项目定制条款追加至第 5 节。

## 1. 类型与契约约束
- 严格遵守 `strict` TypeScript 类型检查，**禁止用 `as any` / `@ts-ignore` 强行消错**。
- 所有 HTTP / RPC / MQ 入口必须做运行时 Schema 校验（复用项目既有 Zod / class-validator / TypeBox），禁止信任未校验的 `req.body` 或 `req.query`。
- 严禁擅自新增 npm 依赖或混用两套 ORM / HTTP 客户端 / 日志库。

## 2. 分层、异步与错误边界
- Route / Controller 层仅做 Schema 校验、鉴权透传与响应序列化；业务逻辑与数据库事务全部下沉至 Service 层。
- 严禁产生未捕获 Promise（floating promise）与无超时的外部 HTTP 请求；所有外部调用必须显式设置 `timeout` 与错误处理。
- 严禁在 `catch` 块中返回假数据掩盖故障或泄露内部堆栈给客户端。

## 3. 多租户、权限与数据迁移
- 所有数据库读写必须显式限定租户/归属过滤条件，缺失身份上下文时直接返回 401/403，严禁写死默认测试账号。
- 数据库迁移（Prisma / Drizzle / Knex）遵循向前兼容原则（Expand-Only），严禁直接删列、改列名或修改已提交历史迁移文件。

## 4. 工程与可观测性
- 严禁使用 `console.log` 替代结构化日志器（Pino / Winston 等）；严禁将密钥、Token、敏感个人隐私明文打印到日志。

## 5. 项目定制条款（按需补充，严控总长 ≤ 120 行）
- <!-- TODO: 补充包管理器（pnpm/npm/yarn）、ORM、启动与测试命令 -->
