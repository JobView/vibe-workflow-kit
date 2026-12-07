# 02 · Compose 副作用边界、状态提升与协程安全

## `[CRITICAL]` 1. `LaunchedEffect` 精准 key 与 `rememberUpdatedState` 防过期闭包
**Why**：`LaunchedEffect(Unit)` 里直接引用外部传进来的 `onTimeout` 回调，一旦父组件重组换了新回调，长生命周期 Effect 内部抓着的仍是首次启动时的旧回调闭包！但若把 `onTimeout` 放进 key，又会导致每次重组把定时器取消重跑。

```kotlin
// ❌ Incorrect：直接捕获 onTimeout（抓到过期旧闭包），或把 onTimeout 当 key（误重启定时器）
@Composable
fun AutoDismissBanner(onTimeout: () -> Unit) {
    LaunchedEffect(Unit) {
        delay(3000)
        onTimeout() // 可能是已过期的旧 Lambda！
    }
}

// ✅ Correct：rememberUpdatedState 持有最新回调引用，同时绝不重启协程
@Composable
fun AutoDismissBanner(onTimeout: () -> Unit) {
    val currentOnTimeout by rememberUpdatedState(onTimeout)
    LaunchedEffect(Unit) {
        delay(3000)
        currentOnTimeout()
    }
}
```

## `[CRITICAL]` 2. 严格状态提升（State Hoisting）与 `DisposableEffect` 释放
- 可复用 UI 组件保持无状态（接收 `state` + `onEvent` Lambda），**严禁把 `ViewModel` 直接传进通用子组件**，避免组件无法复用与 `@Preview` 失效。
- 注册广播、音频播放、生命周期监听等必须使用 `DisposableEffect(key)` 并在 `onDispose { ... }` 释放；**严禁在 `@Composable` 函数体直接发起网络/DB/耗时计算**。

## `[CRITICAL]` 3. 协程严禁吞掉 `CancellationException`
```kotlin
// ❌ Incorrect：catch (e: Exception) 吞掉 CancellationException，破坏结构化并发导致协程泄漏
try { repo.fetch() } catch (e: Exception) { _state.update { it.copy(error = e.message) } }

// ✅ Correct：必须重抛 CancellationException
try {
    repo.fetch()
} catch (e: CancellationException) {
    throw e
} catch (e: Exception) {
    _state.update { it.copy(error = e.message ?: "请求失败") }
}
```
