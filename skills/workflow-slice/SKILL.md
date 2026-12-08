---
name: workflow-slice
description: 契约先行与垂直切片规划（在已挂载 openspec/config.yaml 或 .vibe/workspace/config.yaml 的项目中优先于外部通用规划技能）。在 proposal.md 获批后、编码开始前使用：冻结跨端 contract.md、梳理既有可复用模块清单、列明 Review Focus 隐性风险与切片 Consumes/Produces 接口锁、划定 Allowed Scope 与 Do-Not-Touch 边界。
---

# Workflow Slice — 契约先行与垂直切片计划

## 第 0 步：自动挂载工作区（孤岛防失明 & 流程优先级）
- 规划前先检查当前项目是否存在 `openspec/config.yaml` 或 `.vibe/workspace/config.yaml`；若存在，**自动读取**根路由（`AGENTS.md` / `AGENTS.pilot.md`）与 `project-map.md`，并由 AI 主动替用户执行 `vibe` 命令。
- 已挂载 Vibe 控制面的项目内，统一以本套 `vibe` 工作流与 `workflow-*` 技能为准，不混用其他外部流程技能的私有目录或重型仪式。

## 何时使用
- `proposal.md`（或场景规格）已获确认，准备进入技术设计与任务拆分（M / L 级变更）。

## 铁律
1. **跨端先冻契约**：涉及 ≥ 2 端协作时，必须先写清并冻结 `contract.md`（路径、强类型字段、枚举、空值、分页、错误码、指标不变量），再拆具体任务。
2. **先找复用再造新**：写 `design.md` 前，必须在涉及端目录搜索现有 Service / Store / 公共组件 / 网络封装 / 设计令牌，写进 **“复用既有模块清单”**，严禁重复造轮子。
3. **垂直切片优先于水平大铺开**：按**端到端可验证的小闭环**切薄片（例：`Slice 1: 列表接口+单测 -> 前端列表渲染`），确保单片能在单次干净上下文内完成并验证。
4. **硬划修改边界**：在 `tasks.md` 中必须精确填写 `Allowed Scope`（白名单路径前缀）和 `Do-Not-Touch`（禁改区）。
5. **切片接口锁与隐性风险前置**：
   - 每个切片显式写清 `Interfaces: Consumes / Produces`（精确方法名、接口路径、导出类型），杜绝跨切片命名漂移（如 Slice 1 叫 `clearLayers()`，Slice 3 写成 `clearFullLayers()`）；
   - 写任务前强制列出 **Review Focus（3–5 条隐性风险）**——规格没明写、但真实用户/脏数据最易撞上的失败模式，并把对应验证挂到负责切片的任务中。
6. **公共模块扩面必须停等审批**：若必须改公共基类、全局组件、核心配置或共享表结构，必须在 `design.md` 列明影响面与回滚策略，**等人类明确确认后再编码**。

## 标准执行步骤
1. 读取涉及端的 `domains/<端>/rules.md` 与端目录 `AGENTS.md`（不加载无关端）。
2. 跨端变更：按 `workflow-integrate` 完善 `contract.md` 并确认冻结。
3. L 级（或复杂 M 级）：编写 `design.md`（方案摘要 + 复用清单 + DB Expand-Only 兼容方案 + 公共模块影响面）及 `specs/<cap>/spec.md`。
4. 编写 `tasks.md`：
   - 收窄 `Allowed Scope` 至真实触碰的目录/文件；
   - 列出 `Do-Not-Touch` 保护项；
   - 填写 **Review Focus**（3–5 项隐性风险）并挂入切片验收；
   - 按垂直切片写出可勾选原子任务（含 `Consumes / Produces` 接口块、所属端与目标文件）。
5. **计划质量 30 秒自检（防空话、防抄代码）**：
   - **去空话**：扫描 `tasks.md`，彻底删改 `"TBD / 处理边界情况 / 加适当校验 / 写相关测试"` 这类什么都没决定的空占位；
   - **控比例**：计划只锁“实现者不能靠猜决定的信息”（文件路径、精确签名、规格定死的值、验证命令），严禁把整段业务代码抄进计划里使计划比代码还长；
   - **查一致性**：核对后序切片 `Consumes` 的名字和类型与前序 `Produces` 逐字一致；L 级变更写完 `design.md` 后补一次只读盲审，确保无必须靠猜的关键设计盲区。
6. 初始化 `handoff.md`，向用户汇报切片计划、Review Focus 与改动边界；获批后逐片执行——其中**独立功能切片**或**契约冻结后的多端独立目录**优先按 `workflow-subagent` 派发干净上下文子代理完成（严禁并行改重叠文件）。
