# Spring Boot 黄金微范例（Kotlin + MyBatis-Plus + Flyway）

> 新起服务或新增业务模块时按需加载（`vibe context <id> --patterns`），直接对齐分层结构与标准写法。

## 1. 推荐目录树
```text
src/main/kotlin/<pkg>/
├── controller/       # 轻薄 REST 入口（@Valid 强类型 DTO + 统一 ApiResponse）
├── service/          # 业务编排与事务边界（外部调用放事务外）
├── mapper/           # BaseMapper<T> + 原生 @Select（含已删/复杂聚合）
├── model/
│   ├── entity/       # 实体映射（deleted_at 软删 + 自动审计填充）
│   └── dto/          # 强类型 Request / Response DTO（禁 Map<String, Any?>）
└── config/           # 拦截器、MyBatis-Plus 插件、外部客户端超时配置
```

## 2. 黄金范例：软删除实体 + 原生回收站查询 + 轻薄 Controller / Service
```kotlin
// 1) 软删除 + 自动填充实体（YAML 必须用单层引号配置 logic-not-delete-value: 'null' 或 "null"）
@TableName("biz_order")
data class OrderEntity(
    @TableId(type = IdType.AUTO) var id: Long? = null,
    var tenantId: String = "",
    var orderNo: String = "",
    var payAmount: Long = 0, // 单位：分
    @TableField(fill = FieldFill.INSERT) var createdAt: OffsetDateTime? = null,
    @TableField(fill = FieldFill.INSERT_UPDATE) var updatedAt: OffsetDateTime? = null,
    @TableLogic(value = "null", delval = "NOW()") @TableField("deleted_at") var deletedAt: OffsetDateTime? = null,
)

// 2) Mapper：查含已删除数据时手写显式列原生 SQL（不删 @TableLogic，严禁 SELECT *）
@Mapper
interface OrderMapper : BaseMapper<OrderEntity> {
    @Select(
        "SELECT id, tenant_id, order_no, pay_amount, created_at, updated_at, deleted_at " +
            "FROM biz_order WHERE tenant_id = #{tenantId} AND order_no = #{orderNo} LIMIT 1"
    )
    fun findIncludeDeleted(@Param("tenantId") tenantId: String, @Param("orderNo") orderNo: String): OrderEntity?
}

// 3) Controller 轻薄 + 强类型入参 + 租户隔离下沉 Service
@RestController
@RequestMapping("/api/v1/orders")
class OrderController(private val orderService: OrderService) : BaseController() {
    @PostMapping
    fun create(@Valid @RequestBody req: CreateOrderReq): ApiResponse<OrderResp> =
        ApiResponse.ok(orderService.create(currentTenantId, currentUserId, req))
}
```
