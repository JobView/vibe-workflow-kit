# Tasks & Scope Guard: {{TITLE}}

- **Change ID**: `{{CHANGE_ID}}`
- **Type**: `{{TYPE}}`
- **Size**: `{{SIZE}}`
- **Domains**: `{{DOMAINS}}`

## Allowed Scope
> 仅允许修改以下路径前缀或文件（`vibe diff-check {{CHANGE_ID}}` 自动以此做越界核验，按需精确收窄）：

{{ALLOWED_SCOPE_LINES}}

## Do-Not-Touch
> 本次明确禁止修改的文件、目录或逻辑边界（优先级高于 Allowed Scope，命中即触发 `vibe diff-check` 红牌拦截）：

- <!-- TODO: 列出本次明确不能动的存量核心文件/公共组件（例：`server/core/`、`web/src/components/BaseTable.vue`） -->

## Review Focus（隐性风险 3–5 项）
> 规格没明写、但最容易在真实环境把功能搞炸的输入/边界/并发异常（每条必须绑定到下方对应切片的测试/校验里；若确无请显式写“已核查，无额外隐性风险”）：

- <!-- TODO: 风险 1（例：空集合/非法 ID/并发重复提交时的预期行为） -->

## 垂直切片任务清单（Tracer-Bullet Vertical Slices）
> 每个切片尽量打通一条可独立验证的小闭环；**严禁出现“TBD / 处理边界情况 / 加适当校验”这类空决策**，也不要把整段实现代码抄进计划。

### Slice 1: <!-- TODO: 切片名称（例：核心接口 + 单元测试 + 管理端联调） -->
- **Interfaces**: `Consumes:` 无 / `Produces:` <!-- TODO: 精确方法签名、接口路径或导出类型，防止跨切片命名漂移 -->
- [ ] <!-- TODO: [backend] 具体原子任务 + 涉及文件 -->
- [ ] <!-- TODO: [admin/web/mobile] 具体原子任务 + 涉及文件 -->
- [ ] 切片内验证通过（M/L 级同步刷新 `handoff.md`）

### Slice 2: <!-- TODO: 边界/异常场景与补齐 -->
- **Interfaces**: `Consumes:` Slice 1 产出 / `Produces:` <!-- TODO -->
- [ ] <!-- TODO -->
- [ ] 运行 `vibe diff-check {{CHANGE_ID}}` 与分端验收命令，填报 `verify.md`
