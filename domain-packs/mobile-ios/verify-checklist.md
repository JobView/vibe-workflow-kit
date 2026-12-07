# iOS 原生验收门禁（Swift + SwiftUI / UIKit）

## 1. 必跑自动化命令
- 模拟器编译校验：`xcodebuild -workspace <App>.xcworkspace -scheme <Scheme> -destination 'generic/platform=iOS Simulator' build`（或在 `domain.yaml` 中配置本项目实际 scheme / `swift test` 命令）
- 单元测试：`xcodebuild test ...` 或 `swift test`

## 2. iOS 专项核查项
- [ ] 无新增危险强解包（`!` / `try!` / `as!`），`Codable` 模型缺省字段与类型对齐 `contract.md`
- [ ] 所有 UI 状态更新在 `@MainActor` 执行，无明显闭包循环引用与未取消 `Task`
- [ ] 已适配 Safe Area、键盘避让、Dark Mode 与长文本截断
- [ ] 敏感 Token/凭证使用 Keychain 存储，未写入 `UserDefaults` 或明文日志
- [ ] Loading / 空态 / 弱网错误重试分支完整

## 3. 高风险人工必审触发器（命中须在 `verify.md` 标 `[!]`）
- `Info.plist` 隐私权限声明、`.entitlements`、推送/后台模式/Universal Links 配置
- `.xcodeproj/project.pbxproj`、`Package.swift`、`Podfile` 工程与依赖改动
- 登录态/Keychain、内购（StoreKit）、音视频/通话（CallKit/AVFoundation）
- **真机实测说明**：未在真机/模拟器实测的交互、系统权限弹窗与后台行为，必须在 `verify.md`“尚未验证清单”如实披露
