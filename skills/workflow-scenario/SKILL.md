---
name: workflow-scenario
description: 多场景日常开发流程路由与执行手册（在已挂载 openspec/config.yaml 或 .vibe/workspace/config.yaml 的项目中优先于外部通用流程技能）。当用户提出性能优化（慢 SQL/接口延迟/前端体积渲染/移动端卡顿）、安全重构/技术债清理、线上紧急止血（hotfix）或技术预研/方案选型（spike）时自动触发：3 秒完成 --type + --size 二维定性，拉起对应场景模板并执行轻量化闭环。
---

# Workflow Scenario — 日常多场景定性路由与执行手册

## 第 0 步：自动挂载工作区（孤岛防失明 & 流程优先级）
- 开工前先检查当前项目是否存在 `openspec/config.yaml` 或 `.vibe/workspace/config.yaml`；若存在，**自动读取**其指向的根路由（`AGENTS.md` / `AGENTS.pilot.md`）与 `project-map.md`，并由 AI 主动替用户执行 `vibe` 命令。
- 已挂载 Vibe 控制面的项目内，统一以本套 `vibe` 工作流与 `workflow-*` 技能为准，不混用其他外部流程技能的私有目录或重型仪式。

## 第一步：3 秒二维定性（收到任务先定性，不瞎开干）

| 场景类型（`--type`） | 典型用户诉求 | 路由去向与 CLI 起手式 |
| :--- | :--- | :--- |
| **`feat`**（默认） | 新需求、功能迭代、跨端新增能力 | 转交 **`workflow-grill`** → `vibe new <slug> --type feat --size S\|M\|L` |
| **`fix`** | Bug 排查、测试失败、报错修复 | 转交 **`workflow-debug-breaker`** → `vibe new <slug> --type fix` |
| **`perf`** | 慢 SQL、接口耗时高、前端首屏/包体大、端侧掉帧/重组 | **本技能执行（Karpathy Loop）** → `vibe new <slug> --type perf` |
| **`refactor`** | 模块拆分、清理技术债、解耦重构（不改业务行为） | **本技能执行（Tidy First + Mikado）** → `vibe new <slug> --type refactor` |
| **`hotfix`** | 线上故障、紧急止血、生产告警抢修 | **本技能执行（止血快车道 + 24h 补债）** → `vibe new <slug> --type hotfix` |
| **`spike`** | 技术调研、库/架构选型、可行性验证、要不要做某方案 | **本技能执行（Explore Mode → ADR）** → `vibe new <slug> --type spike` |

> **轻量豁免**：若只是极小的单端 S 级微改动（≤ 3 文件、不动 DB/契约/公共模块），可只做口头范围声明并遵守下方核心禁令，不必强建重目录；中大型或跨会话任务一律用 `vibe new <slug> --type <类型>` 落盘。

---

## 场景 A：性能优化（`--type perf` — Karpathy Loop 指标闭环）
1. **锁单一主指标与护栏（改码前必做）**：在 `benchmark.md` 锁死 **1 个核心标量指标**（SQL `EXPLAIN ANALYZE` 耗时/扫描行数、接口 P95 ms、Bundle KB、Compose/Flutter 重组或帧率）+ **正确性护栏**（原有测试 100% 通过）。
2. **先跑 Before 基线**：固定衡量命令、数据规模与预热方式，**未测出真实基线前严禁修改任何业务代码**。
3. **单变量微步实验**：每次只改 1 个假设点（如加复合索引 / 消 N+1 / 拆包 / 稳状态），严禁同时改 5 处无法归因。
4. **严格 Keep / Discard**：跑完实验立即复测指标 + 正确性护栏；**无明显收益或破坏正确性立刻回滚并标记 `DISCARD`**，把轮次结果记入 `benchmark.md` 实验日志表（防止后续会话重复踩无效方向）。
5. **达标即停**：达到目标阈值后走 `workflow-close-retro` 验收归档，不陷入过度微优化。

---

## 场景 B：安全重构 / 消债（`--type refactor` — Tidy First + 安全网 + Mikado）
1. **Tidy First 零混改铁律**：结构重构与业务行为变更**绝对分离**；重构期间外部 API 入出参、DB 语义、UI 行为 100% 等价，顺手发现的新需求或功能 Bug 必须另起变更单。
2. **特征测试安全网前置（Characterization Gate）**：动无单测覆盖的核心老代码前，先补“行为快照单测”锁住当前真实行为，**看到绿灯后再开始重构**。
3. **Mikado 依赖树小步推进（M/L 级）**：在 `refactor.md` 维护前置依赖树；某一步导致大面积编译或测试报错时，**严禁硬着头皮连环打补丁**，立刻回滚该步，把前置依赖拆成叶子步骤单独完成并保持全程可编译、测试常绿。
4. **消融简化收尾**：转交 `workflow-close-retro` 做 Diff 消融自检与全量测试验证。

---

## 场景 C：线上应急止血（`--type hotfix` — 快车道 + 24h 补债）
1. **跳过重文档进入快车道**：不走 `workflow-grill` / `proposal.md` / `design.md`，直接建 `vibe new <slug> --type hotfix`（仅生成 `incident.md` + `verify.md`）。
2. **先定级与评估回滚/降级**：优先判断能否直接回滚或切配置开关止血；确需代码补丁时，严控**最小爆炸半径**，**绝对禁止在救火期顺手重构、格式化或升级依赖**。
3. **严守发版红线**：本地验证通过后汇报给人类，**未经明确指令严禁擅自远程发布或强推主干**。
4. **强制 24h 补债闭环**：线上恢复后将状态记为 `MITIGATED (待补债)` 留在 `changes/`；24h 内补完 `incident.md` 三项债（① 永久回归测试 RED→GREEN；② 简版无责复盘与漏网层分析；③ 反哺 1 条原子防呆规则进 `rules.md` 或立根治单）后，再走 `vibe archive` 关单。

---

## 场景 D：技术预研 / 方案选型（`--type spike` — Explore Mode → ADR）
1. **只探索不合生产代码（铁律）**：默认只读代码、文档与基准数据调研；若需写 PoC 原型验证可行性，仅允许在 scratch 或独立临时分支编写抛弃型代码，**严禁把原型凑合直接合入生产分支**。
2. **锁定时间盒与未知项**：在 `spike.md` 写明投入上限与 1–3 个必须回答的问题，避免无止境发散。
3. **多方案对比与淘汰原因**：至少对比 2 个候选方案，**必须写清落选方案的否决原因**，防止未来新会话的 AI 翻旧账。
4. **归档直通 ADR**：结论确认后执行 `vibe archive <change-id>`，自动在 `adr/` 生成 `ADR-YYYYMMDD-<slug>.md` 草案留档；若拍板落地，再另起干净的 `vibe new <slug> --type feat --size M|L` 变更单。
