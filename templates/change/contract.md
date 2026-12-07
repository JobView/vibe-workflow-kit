# 跨端契约（Cross-Domain Contract）: {{TITLE}}

- **Change ID**: `{{CHANGE_ID}}`
- **涉及端**: `{{DOMAINS}}`
- **契约版本**: v1（冻结前允许调整，冻结后变更须同步更新本文件）
- **状态**: Draft / Frozen

> **硬规则**：涉及 ≥ 2 个端协作时，必须在写业务代码前冻结本契约。后端、前端、管理端、移动端严格以本契约为唯一字段真相源，归档后自动沉淀至 `specs/_contracts/`。

## 1. 接口清单

| 方法 | 路径 | 鉴权与租户上下文 | 说明 |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/...` | 登录态 + Tenant Context | <!-- TODO --> |

## 2. 请求与响应结构（强类型，严禁含糊 `Map`/`any`）

### 2.1 `<接口名称>`
- **Request**:
```json
{
  "field": "type & constraint"
}
```
- **Response (`data`)**:
```json
{
  "id": "string",
  "status": "ENUM_A | ENUM_B"
}
```

## 3. 枚举、空值、分页与错误码约定
- **分页格式**：<!-- TODO: 如 page/pageSize -> total/items -->
- **空值与默认行为**：<!-- TODO -->
- **业务错误码与各端展示策略**：
  | 错误码 | 触发场景 | 消费端处理方式 |
  | :--- | :--- | :--- |
  | `ERR_EXAMPLE` | <!-- TODO --> | <!-- TODO --> |
