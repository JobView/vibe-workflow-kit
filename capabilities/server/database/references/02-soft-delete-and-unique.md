# 02 · 软删除与唯一约束兼容

## `[CRITICAL]` 1. 唯一索引必须兼容 `deleted_at` 软删除
**Why**：普通 `UNIQUE(tenant_id, code)` 会把已软删除的历史行也算进唯一键，导致业务删除一条记录后再建同名记录永远报 `duplicate key`。

```sql
-- ❌ Incorrect：普通唯一索引与软删除冲突
CREATE TABLE biz_tag (
  id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tenant_id  VARCHAR(64) NOT NULL,
  tag_code   VARCHAR(64) NOT NULL,
  deleted_at TIMESTAMPTZ NULL,
  UNIQUE (tenant_id, tag_code)
);

-- ✅ Correct A (PostgreSQL 推荐)：部分唯一索引，仅未删除行参与唯一约束
CREATE UNIQUE INDEX uk_biz_tag_tenant_code
  ON biz_tag (tenant_id, tag_code)
  WHERE deleted_at IS NULL;

-- ✅ Correct B (MySQL 8+)：生成列 + 唯一索引（利用 MySQL 唯一索引忽略 NULL）
ALTER TABLE biz_tag
  ADD COLUMN active_flag TINYINT GENERATED ALWAYS AS (IF(deleted_at IS NULL, 1, NULL)) STORED;
CREATE UNIQUE INDEX uk_biz_tag_tenant_code ON biz_tag (tenant_id, tag_code, active_flag);
```

## `[HIGH]` 2. 多对多中间表禁“复合主键 + 软删除”
**Why**：若把 `(a_id, b_id)` 设为复合主键，软删后无法再次插入同一对关联，只能被迫硬删或写复杂复活逻辑。

```sql
-- ❌ Incorrect：复合主键 + deleted_at 导致解绑后无法重绑
CREATE TABLE role_permission_rel (
  role_id VARCHAR(64) NOT NULL,
  perm_id VARCHAR(64) NOT NULL,
  deleted_at TIMESTAMPTZ NULL,
  PRIMARY KEY (role_id, perm_id)
);

-- ✅ Correct：单列主键 + 部分唯一索引（PG）
CREATE TABLE role_permission_rel (
  id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  role_id    VARCHAR(64) NOT NULL,
  perm_id    VARCHAR(64) NOT NULL,
  deleted_at TIMESTAMPTZ NULL
);
CREATE UNIQUE INDEX uk_role_perm_active
  ON role_permission_rel (role_id, perm_id)
  WHERE deleted_at IS NULL;
```

**验证信号**：执行“插入 → 软删除（`SET deleted_at = NOW()`）→ 插入相同业务键”三步测试必须成功，且重复插入两条未删除记录必须触发唯一约束报错。
