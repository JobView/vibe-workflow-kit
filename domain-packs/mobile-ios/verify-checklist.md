# iOS 原生验收门禁（Swift + SwiftUI / UIKit）

## 1. 必跑自动化命令
- 模拟器编译校验：`xcodebuild -workspace <App>.xcworkspace -scheme <Scheme> -destination 'generic/platform=iOS Simulator' build`（按 `domain.yaml` 实际配置执行）
- 单元测试：`xcodebuild test ...` 或 `swift test`

## 2. 底座、契约与 iOS 专项核查
- [ ] 页面复用统一导航/Loading 与设计令牌，已适配 Safe Area、键盘避让、Dark Mode 与长文本截断
- [ ] 二级页进出底栏显隐正常，无 View `body` 内直发网络/业务逻辑
- [ ] 无新增危险强解包（`!` / `try!` / `as!`），`Codable` 强类型模型对齐 `contract.md` 且缺省字段安全
- [ ] UI 状态均在 `@MainActor` 更新，无闭包循环引用与未取消 `Task`
- [ ] 敏感 Token/凭证仅存 Keychain，未写入 `UserDefaults` 或明文日志；Loading / 空态 / 弱网重试完整

## 3. 高风险人工必审与真机回归触发器（命中须在 `verify.md` 标 `[!]`）
- `Info.plist` 隐私权限、`.entitlements`、推送/后台模式/Universal Links、`.xcodeproj` / `Package.swift` / `Podfile` 改动
- 根导航/Tab 脚手架改动（需确认全 Tab 切换、二级页进出与状态保留回归）
- Keychain 登录态、StoreKit 内购、CallKit / AVFoundation 音视频与通话能力
- **真机实测披露**：未在真机实测的交互、系统权限弹窗与后台行为，必须如实写入 `verify.md`“尚未验证清单”
