# 移动端垂直规范（Flutter / Dart）

> **篇幅预算**：≤ 120 行。改 Flutter 代码前必须加载本文件；项目定制条款追加至第 6 节。

## 1. 单一 UI 底座与设计令牌纪律
- **单一脚手架、唯一标题栏、唯一 Loading 与统一转场**：页面差异通过能力参数扩展，严禁同类页面另造平行脚手架或混用默认样式冲突控件。
- **页面文件零裸 hex、零裸尺寸**：颜色、文字样式、间距统一取自项目设计令牌（Theme / AppColors / AppDimens）；处理好 `SafeArea`、键盘遮挡与文本防溢出（`maxLines` + `TextOverflow.ellipsis`）。

## 2. 分层、状态管理锁死与导航栈边界
- 严格遵循项目既有页面分层（如 GetX 四要素 `page / logic / state / binding` 或既有 Riverpod / BLoC），**严禁同一项目混用两套状态管理框架**。
- UI Widget 层仅做渲染与事件转发，业务逻辑与网络请求下沉至 Logic / Controller / Repository。
- 明确**根路由栈 vs 底部 Tab 子栈**边界：二级详情页挂根栈（底栏自动隐藏），切 Tab 保持原有页面状态。

## 3. 全生命周期强类型网络契约
- 请求与响应全链路严禁使用动态 `Map<String, dynamic>` 透传至页面或做不安全深层裸取（`json['a']['b']`）；所有字段解析与空安全兜底收敛在强类型 Model，严格对齐 `contract.md`。

## 4. 生命周期、配置与真机验证边界
- 所有 `TextEditingController`、`ScrollController`、`StreamSubscription`、`Timer`、`AnimationController` 必须在 `dispose`/`onClose` 释放；异步回调操作 `BuildContext` 前必查 `mounted`。
- 禁止未经批准修改 `pubspec.yaml` 核心依赖、签名配置或原生权限（`AndroidManifest.xml` / `Info.plist`）。
- **日常开发默认 `flutter analyze` + `flutter test`（编译通过 ≠ 真机验收通过）**；涉及导航/脚手架改动需做全 Tab 与二级页回归，未真机实测的交互/权限场景必写入 `verify.md`“尚未验证清单”。

## 5. 项目定制条款（按需补充，严控总长 ≤ 120 行）
- <!-- TODO: 补充本项目状态管理框架、唯一脚手架/设计令牌路径、路由注册表与打包命令 -->
