# Android 原生垂直规范（Kotlin + Jetpack Compose）

> **篇幅预算**：≤ 120 行。改 Android 原生代码前必须加载本文件；项目定制条款追加至第 6 节。

## 1. 单一 UI 底座与设计令牌零裸值
- **一条脚手架、一条标题栏、一套 Loading、一套转场**：所有页面走项目唯一脚手架与标题栏，差异通过能力参数扩展，**严禁另造平行脚手架或直接混用样式冲突的原生控件**（如裸 M3 `TopAppBar` / `CircularProgressIndicator` / `NavigationBar`）。
- **页面文件零裸 hex、零裸尺寸**：颜色、字体、尺寸全部取自项目设计令牌（Colors / Text / Dimens），不要盲目套用行高/阴影与设计稿不一致的默认主题值。

## 2. 导航栈硬边界（根返回栈 vs Tab 子栈）
- **二级详情页一律挂载根返回栈**（进入后底栏自动消失），底部 Tab 子栈仅承载 Tab 根页，严禁把二级页错挂进 Tab 子栈。
- 多 Tab 子栈状态必须显式逐个声明（如 `rememberNavBackStack`），**严禁在循环或条件分支（`when`/`if`）中创建 `remember` 子栈状态**，且各子栈使用独立保存器。
- 页面转场统一走全局定义，单页例外仅通过 entry metadata 覆盖，禁止页面各自手写 `transitionSpec`。

## 3. 单向数据流与全生命周期强类型契约
- UI State 收敛为不可变 `data class` + `StateFlow`，严禁在 `@Composable` 内直发网络/IO；副作用使用 `LaunchedEffect` / `DisposableEffect` 并传稳定 key。
- **全生命周期严禁动态 `Map<String, Any?>`**（包括 Retrofit `@Body` / `@QueryMap` / 嵌套字段 / 响应泛型，防 `validateResolvableType` 反射崩溃）；**Repository 层严禁 `(res["x"] as? Number)` 裸强转**，全部收敛至强类型 Request/Response DTO 并严格对齐 `contract.md`。
- 严禁吞掉协程 `CancellationException`，严禁主线程阻塞 IO；新增序列化 DTO 确认具备混淆保留规则（`@Keep` / `@Serializable` / ProGuard）。

## 4. 构建配置与真机回归边界
- 签名口令独立于构建脚本（如 `keystore.properties`），版本号/包名收敛在单一声明式配置；改动 `AndroidManifest.xml`、依赖、`proguard-rules.pro` 须先获批。
- **日常开发默认 `./gradlew :app:compileDebugKotlin` + 单测（编译通过 ≠ 真机验收通过）**；涉及脚手架/导航改动必须安排**全 Tab 切换 + 二级页进出 + 切回状态保留**真机回归；未真机实测项必须写入 `verify.md`“尚未验证清单”。

## 5. 项目定制条款（按需补充，严控总长 ≤ 120 行）
- <!-- TODO: 补充唯一脚手架/标题栏/Loading/设计令牌路径、Navigation 版本与真机验证注意项 -->
