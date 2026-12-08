# Android 原生专属规范（Kotlin + Jetpack Compose）

> **篇幅预算**：≤ 120 行。移动端公共红线见能力卡：`mobile/ui-nav`、`mobile/network-offline`、`mobile/release-device`；标准目录树与黄金样板见 `patterns.md`。

## 1. Compose UDF 与重组纪律
- UI State 收敛为不可变 `data class` + `StateFlow`，严禁在 `@Composable` 函数体内直接发起网络/数据库 IO 或修改可变全局变量。
- 副作用使用 `LaunchedEffect` / `DisposableEffect` 并传稳定 key；`LazyColumn` 列表项必须提供稳定 `key` 防错位与过度重组。
- 严禁直接使用与项目设计系统冲突的裸 M3 控件（如裸 `TopAppBar` / `CircularProgressIndicator` / `NavigationBar`），页面内严禁重复调用 `statusBarsPadding()`（归标题栏管）。

## 2. Navigation 3 / 多 Tab 返回栈硬坑
- 多个 Tab 子栈必须**显式逐个无条件声明** `rememberNavBackStack`，**严禁放进 `for` 循环、`associateWith` 或 `when`/`if` 条件分支**（`remember` 槽位撞键会导致状态串乱），且每条子栈独立持有一套 `SaveableStateHolder` + `ViewModelStore` decorator。
- Navigation 3 Route 必须实现 `NavKey` 接口且标注 `@Serializable`（如 `sealed interface AppRoute : NavKey`）以通过 `rememberNavBackStack` 编译并支持进程重建恢复；单页转场例外通过 entry metadata 覆盖，禁止页面手写全局转场。

## 3. 协程、Retrofit 与混淆红线
- **严禁捕获 `CancellationException` 后吞掉不重抛**；严禁在主线程执行阻塞 IO。
- **严禁在 Retrofit `@Body` / `@QueryMap` / 嵌套字段 / 响应泛型使用动态 `Map<String, Any?>`**（触发 `validateResolvableType` 反射崩溃）；新增序列化 DTO 必须确保具备 `@Keep` / `@Serializable` / ProGuard 混淆保留规则。
- 表单页合理使用 `imePadding()`；真机自动化测试前注意安全输入法会致截屏 0 字节、需确认焦点窗口为自身包名。

## 4. 深度专题索引（命中具体场景按需翻阅 `references/`）
- `references/01-stability-and-recomposition.md`：`@Immutable`/`@Stable` 稳定性、`derivedStateOf` 高频降频、列表 `key`
- `references/02-side-effects-and-udf.md`：`LaunchedEffect` key、`rememberUpdatedState` 防过期闭包、禁吞 `CancellationException`
- `references/03-nav3-and-typed-network.md`：Nav3 多 Tab 防撞键、强类型 Retrofit DTO + `@Keep`、单一底座与 `@Preview`

## 5. 项目定制条款（按需补充，严控总长 ≤ 120 行）
- <!-- TODO: 补充唯一脚手架/标题栏/Loading/设计令牌路径、Gradle 模块名与真机调试注意项 -->
