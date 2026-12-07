# iOS 原生垂直规范（Swift + SwiftUI / UIKit）

> **篇幅预算**：≤ 120 行。改 iOS 原生代码前必须加载本文件；项目定制条款追加至第 5 节。

## 1. 并发、内存安全与类型纪律
- **严禁使用强解包 `!` / `try!` / `as!`** 处理网络数据、用户输入或异步回调结果，必须使用 `guard let` / 可选链与明确错误分支。
- 严格遵守主线程 UI 更新约束：ViewModel / UI 驱动状态统一标 `@MainActor`，异步任务优先使用 `async/await` 并在视图销毁时正确取消 `Task`。
- 闭包捕获 `self` 时严格防范循环引用（`[weak self]`），严禁在 `deinit` 可达路径上产生内存泄漏。

## 2. 架构分层与强类型网络契约
- 严格遵循项目既有分层（SwiftUI MVVM / TCA / UIKit MVC-MVVM），严禁在 View `body` 里直调网络层或写复杂业务逻辑。
- 所有接口模型遵循 `Codable` 强类型定义，字段名与 `CodingKeys` 严格对齐 `contract.md`；服务端可能缺省的字段必须声明为可选类型，防止解码直接崩溃。

## 3. 设计令牌、安全区与系统适配
- 严禁硬编码裸色值/裸字体（需兼容 Dark Mode 与 Dynamic Type），统一复用项目既有 Asset Catalog / Theme Tokens 与公共导航/Loading 组件。
- 严禁硬编码刘海/灵动岛/底部 Home Indicator 高度，必须使用系统 Safe Area Insets。

## 4. 工程与上架红线
- 严禁擅自修改 `Info.plist` 隐私描述（`NS*UsageDescription`）、`.entitlements`、签名配置、Bundle ID 或 `Package.swift` / `Podfile` 核心依赖；确需修改必须先经人类确认。
- 敏感凭证（Token / 密钥）只能存入 Keychain，严禁明文存入 `UserDefaults`。

## 5. 项目定制条款（按需补充，严控总长 ≤ 120 行）
- <!-- TODO: 补充 Xcode Workspace/Scheme、最低支持 iOS 版本与 xcodebuild 构建命令 -->
