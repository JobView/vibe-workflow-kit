# Capability: `mobile/network-offline` — 移动端网络契约、登录队列与加密存储准则

> **适用端**：Android Compose、Flutter、iOS 原生。**触发时机**：对接新接口、改拦截器/Token 刷新、处理弱网缓存或本地存储时加载。

## 1. 全生命周期强类型网络契约
- Request / Response 全链路使用**具名强类型 DTO / Model**，严格对齐 `contract.md`；**严禁使用动态 `Map<String, Any?>` / `Map<String, dynamic>`**。
- Repository 层严禁手工裸强转（如 `(res["x"] as? Number)?.toInt()` 或 `json['a']['b']`），所有字段解析、可空容错与默认值转换一律收口在强类型 DTO 中。
- 兼容后端渐进演进：对服务端可能新增的枚举值提供 `UNKNOWN` 兜底分支，对可能缺省的非核心字段声明为可空，防止旧版客户端升级前反序列化直接崩溃。

## 2. 并发 401 Token 静默刷新队列（Single-Flight 模式）
- 首页或切回前台常会同时并发发出 3–5 个请求，若 Token 刚好过期，**严禁并发触发多次 refreshToken 接口**导致旧 Token 互踢。
- 必须使用单飞锁（Single-Flight / Completer / Mutex）收敛刷新：首个 401 发起刷新，其余 401 挂起等待刷新结果后自动重放原请求；刷新失败则统一清登录态并清空返回栈跳转登录页。

## 3. 请求生命周期与本地安全存储
- 页面销毁或搜索输入变化时，主动取消过期在途请求（防旧响应覆盖新结果引发竞态错乱）；写操作按钮带防抖/防连点。
- **敏感凭证（AccessToken / RefreshToken / 用户秘钥）只能存入系统加密存储**（Android Keystore + Jetpack DataStore/Tink，避免已废弃的 `EncryptedSharedPreferences`；iOS Keychain；Flutter `flutter_secure_storage`），严禁明文写入普通 SharedPreferences/UserDefaults 或打印到日志。

## 黄金骨架（Single-Flight 并发 401 刷新协议）
```text
interceptor onResponse(401, req):
  if req.alreadyRetried -> forceLogoutAndResetStack(); return error
  tokenPromise = currentRefreshFuture ??= doRefreshToken().whenComplete { currentRefreshFuture = null }
  newToken = await tokenPromise
  if newToken == null -> forceLogoutAndResetStack(); return error
  return retryRequest(req.withHeader("Authorization", "Bearer " + newToken), alreadyRetried = true)
```
