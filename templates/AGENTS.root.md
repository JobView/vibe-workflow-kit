# {{PROJECT_NAME}} — AI 研发总宪章与路由表

> **硬性篇幅预算**：本文件严格控制在 **≤ 150 行**。各端技术细节严禁堆砌在此，一律下沉至对应端 `domains/<端>/rules.md` 与端目录 `AGENTS.md`，按改动涉及的端**按需加载**。

## 1. 控制面入口（工具无关，所有 AI 工具统一遵循）

- **架构测绘**：`{{WORKSPACE_REL}}/project-map.md`
- **领域术语**：`{{WORKSPACE_REL}}/glossary.md`
- **长期活规格真相源**：`{{WORKSPACE_REL}}/specs/`（跨端契约在 `specs/_contracts/`）
- **进行中变更**：`{{WORKSPACE_REL}}/changes/<change-id>/`
- **本地控制脚本（零外部依赖）**：`{{VIBE_BIN}}`

## 2. 端路由表（改哪端，必须先读对应端规范）

{{DOMAIN_ROUTER_TABLE}}

## 3. 全局不可违背红线（跨端生效）

1. **锁死技术栈与强类型契约**：禁止擅自引入新技术栈/依赖；全端网络入出参严禁裸用动态 `Map`/`any`（除非在 `contract.md` 显式登记第三方回调豁免）。
2. **严守改动边界与扩面审批**：严格遵守 `tasks.md` 的 `Allowed Scope` 与 `Do-Not-Touch`；动公共组件、基类、导航脚手架、核心配置或表结构前必须先报影响面获批。
3. **三权分离与验收边界**：日常开发默认仅限本地编码与本地构建/单测，不自动跑耗时浏览器或真机走查（仅明确要求联调验收或工单闭环时触发 `ego-browser`/真机实测）；**未经明确指令严禁远程部署、执行远端脚本或合并推送 `preview`/`prod` 分支**。
4. **严禁伪造与放水**：严禁在 `catch` 块伪造假数据或硬编码默认身份，严禁削弱测试断言或隐瞒“尚未验证清单”。
5. **双窗口兼容底线**：DB 迁移严格 Expand-Only（旧后端 + 新表结构可跑）；接口演进兼容旧版移动端/小程序。
{{PROJECT_EXTRA_REDLINES}}

## 4. 需求分级流转（模拟真实研发闭环）

| 级别 | 判定标准 | 必走流程与触发门禁 |
| :--- | :--- | :--- |
| **S 级（微型）** | 单端、≤ 3 文件、不动 DB/契约/公共模块 | 亮出改动白名单与验收点 → 编码 → 本端校验 + `git diff --stat`（不走重文档） |
| **M 级（标准）** | 单端常规需求或 2 端联动 | `workflow-grill` → `vibe new --size M` →（跨端必走 `workflow-integrate` 冻 `contract.md` + 后端先行自测）→ `workflow-slice` → 切片实现 → `workflow-close-retro` |
| **L 级（复杂/高危）** | ≥ 3 端联动、新模块、DB 迁移、资金/权限/多租户/公共基类 | 全套 7 工件 + `workflow-grill` → `workflow-integrate` → `workflow-slice` → 独立上下文逐切片实现 → **`workflow-audit`（只读审计 + 逐项决策 + 独立复核）** → `workflow-close-retro` |

## 5. 两个强制保护协议

- **跨工具/跨会话无缝接力（`workflow-handoff`）**：接手前先跑 `{{VIBE_BIN}} context <change-id>` 仅加载最小清单；切工具/结束会话前必须刷新 `handoff.md`（必写当前卡点与**已尝试的失败路径**）。
- **两轮排错熔断（`workflow-debug-breaker`）**：同一报错**连续 2 轮无进展立刻熔断停手**，禁盲猜与全盘重写，先齐集「复现步骤 + 完整日志/堆栈 + 最近 diff」三证据定根因再最小修改。
