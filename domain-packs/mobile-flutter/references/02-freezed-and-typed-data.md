# 02 · Freezed 不可变建模、联合状态与强类型 DTO

## `[CRITICAL]` 1. 全部 State 与 DTO 统一 `@freezed`（禁手写 `copyWith` 与动态 Map）
**Why**：手写 `copyWith` 无法区分“未传参数”与“显式设为 `null`”，且手写 `==`/`hashCode` 极易漏字段导致 Riverpod `select` 失效或无意义重建。

```dart
// ❌ Incorrect：页面或 Repository 直接裸取深层 Map，服务端缺字段直接运行时崩溃
final name = (res['data']['enterprise']['name'] as String);

// ✅ Correct：@freezed + json_serializable 强类型 DTO + 可空/默认值安全兜底
@freezed
abstract class OrderRecordDto with _$OrderRecordDto {
  const factory OrderRecordDto({
    required String id,
    @Default('') String orderNo,
    @Default(0) int amountCents,
    @JsonKey(unknownEnumValue: OrderStatus.unknown)
    @Default(OrderStatus.unknown)
    OrderStatus status,
    String? summary, // 服务端可能缺省的非核心字段声明为可空
  }) = _OrderRecordDto;

  factory OrderRecordDto.fromJson(Map<String, dynamic> json) =>
      _$OrderRecordDtoFromJson(json);
}
```

## `[HIGH]` 2. 复杂业务状态用 Freezed Sealed Union 表达互斥态
```dart
// ✅ Correct：用不可变联合类型彻底消除 isLoading=true 同时 error!=null 的非法中间态
@freezed
sealed class SubmitState with _$SubmitState {
  const factory SubmitState.idle() = SubmitIdle;
  const factory SubmitState.submitting() = SubmitLoading;
  const factory SubmitState.success(String orderId) = SubmitSuccess;
  const factory SubmitState.failure(String message) = SubmitFailure;
}
```

## `[CRITICAL]` 3. 代码生成同步纪律
- 任何新增或修改 `@freezed` / `@riverpod` 文件后，**必须执行 `dart run build_runner build --delete-conflicting-outputs`**，再跑 `flutter analyze` 与 `flutter test`；严禁手工编辑 `*.freezed.dart` / `*.g.dart` 生成文件。
