# iOS 原生垂直规范（Swift + SwiftUI / UIKit）

> **篇幅预算**：≤ 120 行。移动端公共准则见能力卡：`mobile/ui-nav`、`mobile/network-offline`、`mobile/release-device`；标准目录树与黄金样板见 `patterns.md`；项目定制条款追加至末尾「项目定制条款」一节。

## 1. 单一 UI 底座与设计令牌纪律
- 统一复用项目唯一导航容器、标题栏、Loading 与转场样式，差异走参数扩展，严禁各页面另造风格冲突的平行组件。
- 严禁硬编码裸色值、裸字号与刘海/灵动岛/Home Indicator 像素高度，全部取自 Asset Catalog / Theme Tokens 与系统 Safe Area Insets（兼容 Dark Mode 与 Dynamic Type）。

## 2. 导航栈边界与状态分层
- 严守**根导航栈 vs Tab 子栈**边界：二级详情页隐藏底栏（如 `.toolbar(.hidden, for: .tabBar)` / `hidesBottomBarWhenPushed`），切 Tab 保留原滚动与表单状态。
- 严格遵循项目既有分层（SwiftUI MVVM / TCA / UIKit MVVM），严禁在 View `body` 内直调网络或堆叠业务逻辑。

## 3. 强类型契约、并发与内存安全
- **严禁使用强解包 `!` / `try!` / `as!`** 处理网络数据、用户输入或异步回调；所有接口模型遵循强类型 `Codable` 并对齐 `contract.md`（服务端可能缺省字段声明为可选，Repository 禁裸字典强转）。
- UI 驱动状态统一标 `@MainActor`，异步任务优先 `async/await` 并在视图销毁时正确取消 `Task`；闭包捕获 `self` 严格使用 `[weak self]` 防循环引用。

## 4. 工程安全与真机回归边界
- 敏感凭证（Token / 密钥）只能存入 **Keychain**，严禁明文写入 `UserDefaults` 或日志。
- 改动 `Info.plist`（`NS*UsageDescription`）、`.entitlements`、签名/Bundle ID 或 `Package.swift`/`Podfile` 必须先获批。
- **日常开发默认模拟器构建/单测（编译通过 ≠ 真机验收通过）**；涉及导航/Tab 改动必做全 Tab 与二级页回归，未真机实测的权限/推送/系统交互必写入 `verify.md`“尚未验证清单”。

## 5. 项目定制条款（按需补充，严控总长 ≤ 120 行）
- <!-- TODO: 补充 Xcode Workspace/Scheme、最低支持 iOS 版本与 xcodebuild 构建命令 -->
