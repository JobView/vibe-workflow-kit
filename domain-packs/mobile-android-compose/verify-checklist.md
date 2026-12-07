# Android 原生验收门禁（Jetpack Compose）

## 1. 必跑自动化命令
- Debug 编译校验：`./gradlew :app:compileDebugKotlin`（或实际模块 `compileDebugKotlin`）
- 单元测试：`./gradlew :app:testDebugUnitTest`
- 必要时组装检验：`./gradlew :app:assembleDebug`

## 2. 单一底座、导航与强类型专项核查
- [ ] 页面严格使用唯一脚手架/标题栏/Loading/转场与设计令牌，无裸 hex、无裸尺寸、无违规原生控件
- [ ] 二级页挂根返回栈，无循环/分支内创建 `remember` 子栈状态
- [ ] Retrofit 请求/响应全链路强类型 DTO 对齐 `contract.md`，无 `Map<String, Any?>` 与 Repository 裸强转，混淆保留无遗漏
- [ ] `LaunchedEffect` / `DisposableEffect` key 稳定无泄漏，协程未吞 `CancellationException`
- [ ] 状态栏/底栏 Insets、`imePadding` 输入法顶起、Loading / 空态 / 弱网错误重试完整

## 3. 高风险人工必审与真机回归触发器（命中须在 `verify.md` 标 `[!]`）
- `AndroidManifest.xml` 权限/DeepLink/前台服务、`build.gradle*` / `libs.versions.toml` / `proguard-rules.pro` / 签名配置变更
- 脚手架、底栏或导航栈改动（**交付前必须确认全 Tab 切换、二级页底栏显隐与切回状态保留真机回归**）
- 认证拦截器、Token 刷新、加密存储、通话/音频/权限弹窗
- **真机实测披露**：未在真机实测的手势、输入法、权限与后台生命周期场景，必须如实写入 `verify.md`“尚未验证清单”
