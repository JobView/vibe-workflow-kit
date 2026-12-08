# 03 · Navigation 3 多 Tab 坑、单一底座与强类型 Retrofit

## `[CRITICAL]` 1. Navigation 3 多 Tab 返回栈显式无条件声明
**Why**：Compose 的 `remember` 按代码调用位置分配槽位；在 `for` 循环、`associateWith` 或 `when` 分支里调用 `rememberNavBackStack` 会撞槽位键导致各 Tab 返回栈互相污染。

```kotlin
// ❌ Incorrect：在 associateWith 循环内调用 rememberNavBackStack，必然撞键串栈！
val tabStacks = AppTab.entries.associateWith { tab -> rememberNavBackStack(tab.rootRoute) }

// ✅ Correct：逐个显式无条件声明，且每个子栈配独立 decorator（SaveableStateHolder + ViewModelStore）
val homeStack = rememberNavBackStack(AppRoute.Home)
val taskStack = rememberNavBackStack(AppRoute.Tasks)
val messageStack = rememberNavBackStack(AppRoute.Messages)
val mineStack = rememberNavBackStack(AppRoute.Mine)
```
- **根栈 vs Tab 子栈硬边界**：所有二级详情页一律注册在**根 `NavDisplay` 返回栈**，严禁挂进任何 Tab 子栈（否则底栏会跟着二级页走）；所有 Nav3 Route 必须实现 `NavKey`（`sealed interface AppRoute : NavKey`）并标注 `@Serializable`。

## `[CRITICAL]` 2. 全生命周期强类型 Retrofit DTO（防反射崩溃与混淆丢字段）
```kotlin
// ❌ Incorrect：Retrofit 2 遇到 @Body Map<String, Any?> 会因通配符触发 validateResolvableType 崩溃！
@POST("/api/task")
suspend fun createTask(@Body body: Map<String, Any?>): ApiResult<Map<String, Any?>>

// ✅ Correct：强类型具名 Request / Response DTO + @Keep 防 Release 混淆删字段
@Keep
data class CreateTaskReq(val title: String, val contacts: List<TaskContactInput>)

@POST("/api/task")
suspend fun createTask(@Body req: CreateTaskReq): ApiResult<CreateTaskRespDto>
```
- Repository 层严禁 `(res["count"] as? Number)?.toInt()` 裸强转，所有字段解析与空值容错收口在 DTO。

## `[HIGH]` 3. 单一 UI 底座、`@Preview` 与真机排坑
- 全工程走唯一 `PageScaffold` / `AppTitleBar` / `AppLoading` / `PageTransitions` 与设计令牌，页面零裸 hex/裸尺寸，严禁裸用 M3 `TopAppBar` / `CircularProgressIndicator`。
- 新建核心组件补充亮/暗主题与空态/数据态 `@Preview`；改脚手架/导航必过全 Tab 切换 + 二级页进出 + 状态保留真机回归（注意安全输入法弹起时 `adb screencap` 可能返回 0 字节，截屏前先收键盘）。
