# Android 原生验收门禁（Jetpack Compose）

## 1. 必跑自动化命令
- Debug 编译校验：`./gradlew :app:compileDebugKotlin`（或按实际模块执行 `./gradlew compileDebugKotlin`）
- 单元测试：`./gradlew :app:testDebugUnitTest`
- 必要时执行 Lint / Release 混淆校验：`./gradlew :app:assembleDebug`

## 2. Compose 与原生专项核查项
- [ ] 页面使用项目唯一脚手架、标题栏、Loading 与设计令牌，无裸 hex/裸尺寸与违规原生控件
- [ ] 二级页面挂载在正确返回栈，返回键与侧滑返回行为正常
- [ ] Retrofit 接口全部使用强类型 DTO，字段与 `contract.md` 一致，混淆保留规则无遗漏
- [ ] `LaunchedEffect` / `DisposableEffect` 无重复触发与内存泄漏，协程未吞掉 `CancellationException`
- [ ] 状态栏/导航栏 Insets、输入法顶起（`imePadding`）、Loading/空态/弱网错误重试均已覆盖

## 3. 高风险人工必审触发器（命中须在 `verify.md` 标 `[!]`）
- `AndroidManifest.xml` 权限、DeepLink、前台服务/推送配置变更
- `build.gradle*` / `libs.versions.toml` / `proguard-rules.pro` 变更
- 认证鉴权拦截器、Token 刷新、本地加密存储、通话/音频/权限弹窗逻辑
- **真机实测说明**：未在真机/模拟器实测的页面手势、权限与后台生命周期场景，必须在 `verify.md`“尚未验证清单”如实标注
