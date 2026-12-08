# 前端 / 管理端验收门禁（Vue 3）

## 1. 必跑自动化命令
- 生产构建与类型校验：`npm run build`（如配 `vue-tsc --noEmit` / `npm run type-check` 一并执行）
- 发版前环境防串味检查：确认构建产物 API Host 与目标环境一致（如 `scripts/check-api-host.mjs`）

## 2. 界面、交互与联调核查项
- [ ] API 请求/响应字段、枚举、空值、分页及错误提示与 `contract.md` 严格对齐，无大面积 `any`
- [ ] Loading / 空态 / 接口报错提示完整，提交按钮防连点，筛选变更已重置页码至第 1 页
- [ ] 无写死的静态企业/租户/超管 ID，动态数据绑定与后端统计口径数字完全一致
- [ ] 无残留调试 `console.log`/`debugger`，业务拒绝与取消请求未滥用 `console.error`
- [ ] 如已执行显式联调/UI 验收（**优先 `ego-browser`，未安装则退化为默认浏览器**）：Console 0 新增报错、Network 0 非预期 4xx/5xx；未做浏览器实测项已如实写入 `verify.md`“尚未验证清单”

## 3. 高风险人工必审触发器（命中须在 `verify.md` 标 `[!]`）
- 全局权限路由（`src/router/`）、菜单鉴权、登录态拦截器与租户切换 Store
- 全局请求封装（`request.ts`）、环境变量（`.env.*`）或构建脚本变更
- 批量删除/导出/状态变更等破坏性操作
- 跨多页面复用的核心多模式公共组件改动
