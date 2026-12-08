# Spring Boot 后端专属规范（Kotlin / Java）

> **篇幅预算**：≤ 120 行。服务端公共准则见能力卡：`server/database`、`server/redis`、`server/api-security`、`server/observability`、`server/async-mq`；标准目录树与黄金样板见 `patterns.md`。

## 1. Spring 分层、事务与上下文陷阱
- Controller 保持轻薄（统一继承受控基类提取请求上下文，禁直接散落操作 `ThreadLocal`），仅做 `@Valid @RequestBody` 校验与响应包装；业务逻辑与事务下沉 Service 层。
- **警惕 `@Transactional` 失效**：严禁同类内部 `this.method()` 自调用期望开启事务；事务必须配置 `rollbackFor = [Exception::class]`；**外部 HTTP/SDK 调用严禁放进 `@Transactional` 内**。
- 凡使用 `ThreadLocal` 存放租户/用户信息，必须在 Filter/Interceptor `finally` 中强制 `clear()` 防线程池复用串租户。

## 2. MyBatis-Plus / JPA 专属防坑
- **MyBatis-Plus 软删除 YAML 引号陷阱**：`deleted_at TIMESTAMPTZ` 注解为 `@TableLogic(value = "null", delval = "NOW()")`，YAML 必须用**单层引号**写 **`logic-not-delete-value: 'null'`**（或 `"null"`，让 SnakeYAML 解析为 4 字符 `"null"` 从而生成 `IS NULL`；无引号 `null` 会变成 Java `null` 退化为 `0`，双层 `"'null'"` 会生成非法 SQL `deleted_at='null'` 导致 PG 报错）。
- 审计时间（`createdAt`/`updatedAt`）由 `MetaObjectHandler` 自动填充，禁业务代码手工赋值；全局挂载 `BlockAttackInnerInterceptor` 防全表误删。
- 查回收站或含已删除数据时，**禁删实体 `@TableLogic`**，必须在 Mapper 手写原生 `@Select` SQL（MyBatis-Plus 不拦截原生 SQL）。
- JPA 场景关闭 `spring.jpa.open-in-view: false`，关联集合用 `JOIN FETCH` / 批量加载防 N+1。

## 3. Flyway 与 SLF4J 专属约束
- 预发与生产共库显式配置 `ignore-migration-patterns: *:future`，`out-of-order` 默认关闭；迁移文件先提交后部署，严禁改历史文件。
- 日志门面强制 SLF4J `{}` 占位符（严禁 Kotlin `"$param"` 拼接），MyBatis 日志固定 `Slf4jImpl`（严禁 `StdOutImpl`）；生产使用 `AsyncAppender` 按天压缩归档，非生产仅输出控制台。

## 4. 深度专题索引（命中具体场景按需翻阅 `references/`）
- `references/01-spring-transactions-and-di.md`：依赖版本探测、`@Transactional` 四大失效陷阱、`ThreadLocal` 清理
- `references/02-orm-mybatis-jpa-pitfalls.md`：MyBatis-Plus `'null'` 单引号坑、原生查回收站、JPA OSIV 与 N+1
- `references/03-concurrency-and-virtual-threads.md`：Java 21 虚拟线程 N+1 乘数、防 `synchronized` Pinning 与显式背压

## 5. 项目定制条款（按需补充，严控总长 ≤ 120 行）
- <!-- TODO: 补充本项目子模块结构、基类、认证上下文与构建命令 -->
