# 02 · MyBatis-Plus / JPA 专属防坑与 Kotlin 空安全

## `[CRITICAL]` 1. MyBatis-Plus 软删除 YAML 引号陷阱（实测验证）
**Why**：在 SnakeYAML + Spring Boot + MyBatis-Plus (`TableInfo.formatLogicDeleteSql`) 中：
- **无引号 `null`** → 解析为 Java `null`，MyBatis-Plus 回退为默认值 `"0"` → PG 上报 `operator does not exist: timestamp with time zone = integer`；
- **双层引号 `"'null'"`** → 解析为 6 字符 `"'null'"`，不匹配 `StringPool.NULL ("null")` → 生成非法 SQL `deleted_at='null'` → PG 报 `invalid input syntax for type timestamp with time zone`；
- **单层引号 `'null'` 或 `"null"`** → 解析为 4 字符 `"null"` → 正确生成 `deleted_at IS NULL`。

```yaml
# ❌ Incorrect：无引号 null 变 Java null（退化为 = 0）；双层 "'null'" 生成非法 ='null'
mybatis-plus:
  global-config:
    db-config:
      logic-not-delete-value: null      # ❌ Java null -> deleted_at = 0
      # logic-not-delete-value: "'null'" # ❌ 6 字符 "'null'" -> deleted_at = 'null'

# ✅ Correct：单层引号 'null'（或 "null"），精确生成 deleted_at IS NULL
mybatis-plus:
  global-config:
    db-config:
      logic-delete-field: deletedAt
      logic-delete-value: "NOW()"
      logic-not-delete-value: 'null'
```
- 审计字段（`createdAt`/`updatedAt`）由 `MetaObjectHandler` 统一填充，禁业务代码手填；全局挂载 `BlockAttackInnerInterceptor` 阻断无 `WHERE` 的全表更新/删除。
- **查已删除/回收站记录**：严禁删掉实体的 `@TableLogic`，必须在 Mapper 手写原生 `@Select` SQL（MyBatis-Plus 不拦截原生 SQL）。

## `[CRITICAL]` 2. JPA 必须关闭 OSIV 并根治隐式 N+1
- 必设 `spring.jpa.open-in-view: false`（默认 `true` 会把数据库连接一直占到 HTTP 视图渲染结束，高并发下迅速枯竭连接池）。
- 关联集合查询严禁依赖默认懒加载在循环里触发 N+1，使用 `JOIN FETCH`、`@EntityGraph` 或 `@BatchSize`。

## `[HIGH]` 3. Kotlin 空安全与日志占位符纪律
```kotlin
// ❌ Incorrect：滥用 !! 触发 NPE；用 "$var" 字符串拼接在低级别日志仍产生内存分配
val uid = ctx.userId!!
log.debug("loading user $uid with payload $body")

// ✅ Correct：明确业务异常中断 + SLF4J 占位符 + 异常对象放末尾保堆栈
val uid = ctx.userId ?: throw BizException("未关联有效用户", "UNAUTHORIZED")
log.debug("loading user {} payload={}", uid, body)
```
