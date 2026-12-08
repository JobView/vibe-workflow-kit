---
name: workflow-close-retro
description: 验收门禁、消融简化、活规格归档与复盘反哺（在已挂载 openspec/config.yaml 或 .vibe/workspace/config.yaml 的项目中优先于外部通用验收/收尾技能）。在变更所有切片完成后使用：强制执行新鲜证据 5 步门禁、1 分钟消融简化自检、diff 边界核验、分端真实校验、三段验收单，按场景完成归档（含 hotfix 补债与 spike 转 ADR）与 5 分钟复盘反哺。
---

# Workflow Close & Retro — 硬验收、消融简化、归档与复盘闭环

## 第 0 步：自动挂载工作区（孤岛防失明 & 流程优先级）
- 验收前先检查当前项目是否存在 `openspec/config.yaml` 或 `.vibe/workspace/config.yaml`；若存在，自动由 AI 运行 `vibe diff-check <change-id>`、`vibe verify <change-id> --run`（代码类场景）并在人类确认后执行 `vibe archive <change-id>`。
- 已挂载 Vibe 控制面的项目内，统一以本套 `vibe` 工作流与 `workflow-*` 技能为准，不混用其他外部流程技能的私有目录或重型仪式。

## 何时使用
- 当前变更（`feat`/`fix`/`perf`/`refactor`/`hotfix`/`spike`）编码或预研完毕，准备验收交付与归档。

## 铁律
1. **新鲜证据 5 步门禁（NO COMPLETION CLAIMS WITHOUT FRESH EVIDENCE）**：
   宣称“已完成 / 已修好 / 全通过”前必须严格走完 5 步，缺一步即视为伪造：
   ```text
   1. IDENTIFY ：哪条命令能直接证明这个结论？
   2. RUN      ：在本轮完整现跑一次（绝不认“上轮跑过 / 之前绿过”）
   3. READ     ：完整读完输出、exit code 与失败计数
   4. VERIFY   ：确认证据真能支撑结论（Linter ≠ 编译；单文件单测 ≠ 全量套件；改完代码 ≠ 原症状复现通过；子代理汇报 ≠ 核过真实 git diff）
   5. ONLY THEN：带着实证输出开口汇报
   ```
2. **全量诚实与绝不隐瞒**：跑全量测试套件时看到任何不相关的失败用例，必须按名汇报（隐瞒飘红即伪造报告）；`verify.md` 的“尚未验证清单”必须如实披露。
3. **范围越界必须解释或回退**：`vibe diff-check` 报出越界、禁改区、密钥泄漏或 Linter 规则削弱，必须立即修正或获人类明确批准。
4. **反假测试与归档回写**：核查新增测试无镜像断言、无只测 Mock 自身；通过验收后执行 `vibe archive` 按场景完成回写（`feat` 回写 `specs/` & `_contracts/`；`spike` 生成 `adr/` 草案；`hotfix` 须结清 24h 补债）。
5. **复盘规则严格控长**：反哺回规则文档时，只加 1–2 条真正踩坑的高价值原子规则，并确保不突破行预算（`vibe doctor` 无告警）。

## 标准执行步骤

### 第 1 步：1 分钟 Diff 后消融简化自查（Post-Diff Simplify，代码类场景必做）
在跑最终验收前，只读审视一次自己的 `git diff`：
- 本次新增的包装函数、中间抽象层、泛型、临时兼容分支或过渡变量，**哪些删掉后代码更直白且测试依然全绿？**
- 若删减掉冗余代码，删完后必须重新走第 3 步新鲜验证。

### 第 2 步：范围与边界核验
- 运行 `vibe diff-check <change-id>`，核验 `Allowed Scope`、`Do-Not-Touch`、高风险路径、敏感密钥泄漏与 Linter/编译器配置防篡改。

### 第 3 步：分端新鲜自动化验收（代码类场景必做，`spike` 纯预研免跑构建）
- 对每个涉及端，对照 `domains/<端>/verify-checklist.md` 并运行 `vibe verify <change-id> --run`（编译、全量/模块单测、类型检查、静态分析等），完整读取输出。
- 如本次明确要求浏览器 UI / 联调实测：**优先检测并使用 `ego-browser`（Ego Lite 配套 Skill/MCP，首次执行先跑 `ego-browser skill` 读取本机版本手册）**；若本机未安装 `ego-browser`，则自动退化为当前 AI 工具默认/内置浏览器，绝不阻塞验收。

### 第 4 步：填报三段式验收证据单（`verify.md`）与场景工件收口
- **`feat`/`fix`/`perf`/`refactor`/`hotfix`**：完整填好 `verify.md`（消除所有 `<!-- TODO -->`）并同步完成对应场景工件（`rca.md` / `benchmark.md` / `refactor.md` / `incident.md`）；
- **`spike`（纯预研）**：不走生产 `verify.md`，确认 `spike.md` 中的候选方案对比、淘汰原因与最终决策已填完无 `<!-- TODO -->` 即可提交人类确认。

### 第 5 步：人类确认后执行归档与 5 分钟复盘
- 用户确认后执行 `vibe archive <change-id>`：
  - `feat`/`fix`/`perf`/`refactor`：校验任务全勾 + `verify.md` 及场景工件完备，回写 `specs/` & `_contracts/` 并归档；
  - `hotfix`：门禁校验 `incident.md` 中 **24h 补债 3 项**（永久回归测试 + 无责复盘 + 防呆规则沉淀）全部勾选后归档；
  - `spike`：校验 `spike.md` 完备后自动在 `adr/` 生成 `ADR-YYYYMMDD-<slug>.md` 草案并归档。
- 轻量复盘（Retro）：若有普适坑点，提炼 1 条原子规则反哺至对应端 `domains/<端>/rules.md`（超 120 行则同步压缩旧条目），运行 `vibe doctor` 确认健康。

## 反合理化红旗速查（出现左列措辞或念头 → 立刻停手补证）

| 常见借口 / 红旗词 | 工程现实 |
| :--- | :--- |
| “应该没问题了 / 大概可以 / 看起来是对的” | 禁用推测词；**只有本轮刚跑完的真实输出算证据**。 |
| “上一轮刚跑过测试，我只改了一行注释/小地方” | 只要代码有变动就必须本轮重跑；旧绿灯不证明当前工作区。 |
| “Linter / 类型检查过了，构建肯定没问题” | Linter ≠ 编译器 ≠ 单测；必须跑完对应端全部校验命令。 |
| “那个失败的测试是老问题跟我无关，不用提” | 看到飘红却略过不提 = 伪造报告；必须按测试名如实写进汇报。 |
| “子代理回报说已经改完测过了” | 不盲信汇报，亲自核对 `git diff` 与真实命令输出。 |
