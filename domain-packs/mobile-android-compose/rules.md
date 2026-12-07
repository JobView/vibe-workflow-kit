# Android 原生垂直规范（Kotlin + Jetpack Compose）

> **篇幅预算**：≤ 120 行。改 Android 原生代码前必须加载本文件；项目定制条款追加至第 5 节。

## 1. Compose UI 与状态管理纪律
- 遵循单向数据流（UDF）：UI State 收敛为不可变 `data class` + `StateFlow`，严禁在 `@Composable` 函数体内直接发起网络请求、数据库 IO 或修改可变全局变量。
- 副作用严格使用 `LaunchedEffect` / `DisposableEffect` / `rememberCoroutineScope` 并提供稳定 key，防止重组（Recomposition）引发重复请求或监听泄漏。
- **严禁裸写颜色 hex、裸尺寸与重复脚手架**：统一使用项目设计令牌（Theme Colors / Typography / Dimens）与全局唯一脚手架/标题栏/Loading 组件。

## 2. 导航与返回栈边界
- 严格区分根返回栈与底部 Tab 子栈，二级详情页禁止错放进 Tab 子栈引发底部导航栏残留或返回异常。
- 页面转场动画统一复用项目既有转场定义，禁止各页面手写五花八门的动画。

## 3. 强类型网络契约与协程安全
- **严禁在 Retrofit `@Body` / `@QueryMap` 或响应泛型中使用动态 `Map<String, Any?>`**，必须定义强类型 Kotlin Request / Response DTO 并做好可空字段兜底。
- 严禁捕获 `CancellationException` 后吞掉不重抛（会破坏协程结构化并发）；严禁在主线程做阻塞 IO。

## 4. 权限、混淆与依赖红线
- 新增或改动权限（`AndroidManifest.xml`）、构建依赖（`build.gradle*` / `libs.versions.toml`）、混淆规则（`proguard-rules.pro`）必须先经人类确认。
- 新增序列化 DTO 必须确认具备 `@Keep` / `@Serializable` / 混淆保留规则，避免 Release 包反序列化崩溃。

## 5. 项目定制条款（按需补充，严控总长 ≤ 120 行）
- <!-- TODO: 补充项目唯一脚手架、标题栏、Loading 组件、设计令牌与 Gradle 模块名 -->
