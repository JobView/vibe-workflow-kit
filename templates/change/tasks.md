# Tasks & Scope Guard: {{TITLE}}

- **Change ID**: `{{CHANGE_ID}}`
- **Size**: `{{SIZE}}`
- **Domains**: `{{DOMAINS}}`

## Allowed Scope
> 仅允许修改以下路径前缀或文件（`vibe diff-check {{CHANGE_ID}}` 自动以此做越界核验，按需精确收窄）：

{{ALLOWED_SCOPE_LINES}}

## Do-Not-Touch
> 本次明确禁止修改的文件、目录或逻辑边界（优先级高于 Allowed Scope，命中即触发 `vibe diff-check` 红牌拦截）：

- <!-- TODO: 列出本次明确不能动的存量核心文件/公共组件（例：`server/core/`、`web/src/components/BaseTable.vue`） -->

## 垂直切片任务清单（Tracer-Bullet Vertical Slices）
> 每个切片尽量打通一条可独立验证的小闭环，体量控制在单次干净上下文内完成。

### Slice 1: <!-- TODO: 切片名称（例：核心接口 + 单元测试 + 管理端联调） -->
- [ ] <!-- TODO: [backend] 具体原子任务 + 涉及文件 -->
- [ ] <!-- TODO: [admin/web/mobile] 具体原子任务 + 涉及文件 -->
- [ ] 切片内验证通过并刷新 `handoff.md`

### Slice 2: <!-- TODO: 边界/异常场景与补齐 -->
- [ ] <!-- TODO -->
- [ ] 运行 `vibe diff-check {{CHANGE_ID}}` 与分端验收命令，填报 `verify.md`
