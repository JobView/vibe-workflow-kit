# 01 · Spring 依赖探测、事务代理陷阱与上下文隔离

## `[CRITICAL]` 1. 动手前先探测真实构建版本与框架边界
- 先读 `build.gradle.kts` / `pom.xml` 确认真实 JDK 版本、Spring Boot 版本、WebMVC vs WebFlux、MyBatis-Plus vs JPA；**严禁臆测默认值或暗中升级依赖版本**。
- 依赖注入一律使用**构造器注入**（Kotlin 主构造函数 / Java `final` 字段 + 构造器），严禁字段 `@Autowired`。
- **严禁 Controller 直接返回数据库 Entity**：必须在 Service 边界内显式转换为强类型 Response DTO，防内部字段泄漏与懒加载异常。

## `[CRITICAL]` 2. `@Transactional` 四大静默失效陷阱
**Why**：Spring 事务基于 AOP 动态代理，未走代理或异常处理不当会导致“写了 `@Transactional` 却根本没回滚”。

```kotlin
// ❌ Incorrect 1：同类内部 this 自调用，绕过 Spring AOP 代理，事务完全不生效！
@Service
class OrderService {
    fun submit(req: CreateReq) {
        this.saveOrderInTx(req) // 绕过代理！
    }
    @Transactional(rollbackFor = [Exception::class])
    fun saveOrderInTx(req: CreateReq) { /* ... */ }
}

// ✅ Correct 1：拆到独立 Bean、或使用注入的 TransactionTemplate 显式控制短事务边界
@Service
class OrderService(
    private val txTemplate: TransactionTemplate,
    private val orderMapper: OrderMapper,
    private val externalClient: ExternalClient,
) {
    fun submit(req: CreateReq) {
        val order = checkNotNull(txTemplate.execute {
            val entity = req.toEntity()
            orderMapper.insert(entity) // BaseMapper.insert 返回受影响行数 int，显式返回 entity；execute 可空需 checkNotNull
            entity
        })
        externalClient.notifyWithTimeout(order) // 外部 IO 放在事务外！
    }
}
```
- 其他 3 大失效点：① 非 `public` 方法；② Java 中抛 Checked Exception 未加 `rollbackFor = Exception.class`；③ 内部 `try/catch` 吞掉异常未重抛。

## `[CRITICAL]` 3. `ThreadLocal` 上下文必在 `finally` 清理
**Why**：Servlet 线程池复用线程，拦截器里往 `ThreadLocal` 写入租户/员工上下文后若在异常路径漏调 `remove()`，下一个请求会串读上一位用户的租户数据。
- 所有自定义上下文 `ThreadLocal` 必须在 Filter/Interceptor 的 `finally` / `afterCompletion` 中无条件执行 `clear()`。
