# 小程序垂直规范（微信原生 / UniApp / Taro）

> **篇幅预算**：≤ 120 行。改小程序代码前必须加载本文件；项目定制条款追加至第 5 节。

## 1. 平台硬约束与包体红线
- **主包体积红线（2MB）**：非首屏 Tab 页面一律放分包（`subPackages`），严禁把大图、音频或大体积三方库塞进主包；静态大资源一律走 CDN。
- **严禁使用浏览器 DOM/BOM API**（`window`、`document`、`localStorage`），存储统一走平台封装（`wx.getStorageSync` / `uni.getStorageSync` / `Taro.getStorageSync`）。
- 样式单位严格遵守项目既有规范（`rpx` / 安全区 `env(safe-area-inset-bottom)`），底部固定按钮必须适配全面屏安全区。

## 2. 路由、登录态与授权合规
- 严格区分 `navigateTo`（页面栈上限 10 层）、`redirectTo`、`switchTab`、`reLaunch`，禁止在深层页面无节制 `navigateTo` 导致栈溢出。
- 微信登录态（`code` 换 `openid/token`）与静默刷新必须收敛到统一请求层，禁止在业务页面各自拼装登录逻辑。
- 涉及手机号、定位、相机、相册、订阅消息等隐私授权，必须先检查隐私协议配置与拒绝授权后的降级引导态，严禁强卡死页面。

## 3. 性能与渲染约束
- 严禁在滚动监听或高频回调中频繁调用全量 `setData` 传递大对象；仅更新变化字段，长列表使用分页加载与虚拟列表/节流。
- 分享（`onShareAppMessage`）、支付（`requestPayment`）、扫码场景参数必须做空值与版本兼容校验。

## 4. 网络与环境
- 域名必须走项目统一环境配置（合法域名白名单），严禁硬编码测试 IP 或 HTTP 明文地址。

## 5. 项目定制条款（按需补充，严控总长 ≤ 120 行）
- <!-- TODO: 明确是原生小程序 / UniApp / Taro，补充构建命令与分包目录约定 -->
