import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const KIT_DIR = path.resolve(path.dirname(__filename), '..');
const VIBE_BIN = path.join(KIT_DIR, 'bin', 'vibe');
const PKG = JSON.parse(fs.readFileSync(path.join(KIT_DIR, 'package.json'), 'utf8'));

function runVibe(args, cwd, extraEnv = {}) {
  return spawnSync(process.execPath, [VIBE_BIN, ...args], {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, NO_COLOR: '1', ...extraEnv },
  });
}

function runGit(args, cwd, extraEnv = {}) {
  return spawnSync('git', args, {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, ...extraEnv },
  });
}

function makeTempGitRepo(prefix = 'vibe-test-') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  assert.equal(runGit(['init', '-q'], dir).status, 0);
  assert.equal(runGit(['config', 'user.email', 'test@example.com'], dir).status, 0);
  assert.equal(runGit(['config', 'user.name', 'Test'], dir).status, 0);
  fs.mkdirSync(path.join(dir, 'server', 'src', 'main', 'resources'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'server', 'core'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'admin', 'src'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'flutter-app'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'server', 'src', 'app.ts'), 'export const ok = true;\n');
  fs.writeFileSync(path.join(dir, 'server', 'core', 'base.ts'), 'export const core = 1;\n');
  fs.writeFileSync(path.join(dir, 'server', 'src', 'main', 'resources', 'application-prod.yml'), 'server:\n  port: 8080\n');
  fs.writeFileSync(path.join(dir, 'admin', 'src', 'main.ts'), 'export const ui = true;\n');
  fs.writeFileSync(path.join(dir, 'flutter-app', 'analysis_options.yaml'), 'linter:\n  rules: []\n');
  assert.equal(runGit(['add', '-A'], dir).status, 0);
  assert.equal(runGit(['commit', '-qm', 'init'], dir).status, 0);
  return dir;
}

function fillTodos(filePath) {
  const text = fs.readFileSync(filePath, 'utf8').replace(/<!--\s*TODO.*?-->/gs, 'verified');
  fs.writeFileSync(filePath, text, 'utf8');
}

function checkAllBoxes(filePath) {
  const text = fs.readFileSync(filePath, 'utf8').replace(/- \[ \]/g, '- [x]');
  fs.writeFileSync(filePath, text, 'utf8');
}

test('kit integrity: version sync, line budgets, strict zero coupling, packs & caps', () => {
  const ver = runVibe(['--version'], KIT_DIR);
  assert.equal(ver.status, 0);
  assert.equal(ver.stdout.trim(), `vibe v${PKG.version}`);

  // Subcommand -h prints help without creating a "./-h" directory
  const helpSub = runVibe(['init', '-h'], KIT_DIR);
  assert.equal(helpSub.status, 0);
  assert.match(helpSub.stdout, /Init Options:/);

  const rootLines = fs.readFileSync(path.join(KIT_DIR, 'templates', 'AGENTS.root.md'), 'utf8').split(/\r?\n/).length;
  assert.ok(rootLines <= 150, `AGENTS.root.md exceeded 150 lines (${rootLines})`);

  const packsDir = path.join(KIT_DIR, 'domain-packs');
  for (const entry of fs.readdirSync(packsDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const rulesLines = fs
      .readFileSync(path.join(packsDir, entry.name, 'rules.md'), 'utf8')
      .split(/\r?\n/).length;
    assert.ok(rulesLines <= 120, `${entry.name}/rules.md exceeded 120 lines (${rulesLines})`);
  }

  // Strict zero company/personal/machine coupling check across standalone kit
  const forbidden =
    /\b(aicall|aicallpro|gankao|spring-boot-server|admin_vue|app_ai_outbound_call|gke501001|BaseAdminController|AppResResult|ThreadLocalUtil)\b|\/(Users|home)\/[A-Za-z0-9._-]+\//i;
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.name === '.git' || e.name === 'node_modules') continue;
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full);
      else if (full !== __filename) {
        const content = fs.readFileSync(full, 'utf8');
        assert.ok(!forbidden.test(content), `Forbidden coupling string found in ${full}`);
      }
    }
  };
  walk(KIT_DIR);

  const packsOut = runVibe(['packs'], KIT_DIR);
  assert.equal(packsOut.status, 0);
  assert.match(packsOut.stdout, /Available Domain Packs \(9\)/);
  assert.match(packsOut.stdout, /Riverpod 3 \+ Freezed 3/);

  const capsOut = runVibe(['caps', '--category', 'server'], KIT_DIR);
  assert.equal(capsOut.status, 0);
  assert.match(capsOut.stdout, /server\/database/);
  assert.match(capsOut.stdout, /server\/redis/);
  assert.doesNotMatch(capsOut.stdout, /mobile\/ui-nav/);
});

test('single-repo --auto, boolean flag order, --mode validation, project-scoped skills copy, and "." diff-check (A-01, B-02, B-05, B-07)', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vibe-single-'));
  try {
    assert.equal(runGit(['init', '-q'], dir).status, 0);
    assert.equal(runGit(['config', 'user.email', 'test@example.com'], dir).status, 0);
    assert.equal(runGit(['config', 'user.name', 'Test'], dir).status, 0);
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'demo', dependencies: { fastify: '^4.0.0' } }));
    fs.writeFileSync(path.join(dir, 'tsconfig.json'), '{}');
    fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'src', 'index.ts'), 'export const v = 1;\n');
    assert.equal(runGit(['add', '-A'], dir).status, 0);
    assert.equal(runGit(['commit', '-qm', 'init'], dir).status, 0);

    // Invalid --mode typo MUST fail rather than silently falling back to root
    const badMode = runVibe(['init', dir, '--auto', '--mode', 'isolate'], os.tmpdir());
    assert.notEqual(badMode.status, 0);
    assert.match(badMode.stderr, /Invalid --mode/);

    // Boolean flag --auto BEFORE positional path must NOT swallow targetDir
    const initRes = runVibe(['init', '--auto', dir, '--mode', 'root', '--tools', 'none'], os.tmpdir());
    assert.equal(initRes.status, 0, initRes.stderr);
    assert.equal(fs.existsSync(path.join(dir, 'openspec', 'config.yaml')), true);
    // Root mode mounts 9 project-scoped workflow-* skills as real copies in .agents/skills/ by default
    assert.equal(fs.existsSync(path.join(dir, '.agents', 'skills', 'workflow-grill', 'SKILL.md')), true);
    assert.equal(fs.lstatSync(path.join(dir, '.agents', 'skills', 'workflow-grill')).isSymbolicLink(), false);
    assert.equal(fs.existsSync(path.join(dir, '.agents', 'skills', 'vibe-bootstrap')), false);

    assert.equal(runGit(['add', '-A'], dir).status, 0);
    assert.equal(runGit(['commit', '-qm', 'init vibe'], dir).status, 0);

    // Single-repo "." Allowed Scope MUST pass diff-check (fixes P0 A-01)
    assert.equal(runVibe(['new', 'root-edit', '--type', 'feat', '--size', 'S'], dir).status, 0);
    fs.appendFileSync(path.join(dir, 'src', 'index.ts'), 'export const v2 = 2;\n');
    const dc = runVibe(['diff-check', 'root-edit'], dir);
    assert.equal(dc.status, 0, dc.stdout + dc.stderr);
    assert.match(dc.stdout, /\[PASS\]/);

    // Single-repo context does NOT duplicate AGENTS.md
    const ctx = runVibe(['context', 'root-edit'], dir);
    assert.equal(ctx.status, 0);
    const agentsMatches = ctx.stdout.match(/\bAGENTS\.md\b/g) || [];
    assert.equal(agentsMatches.length, 1, 'AGENTS.md must appear only once in single-repo context');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('isolated init, legacy AGENTS.md protection (.bak), and sync-packs --router custom redline preservation (A-04)', () => {
  const dir = makeTempGitRepo('vibe-iso-');
  try {
    const initRes = runVibe(
      ['init', '.', '--mode', 'isolated', '--domains', 'backend:backend-node:server,admin:web-vue:admin'],
      dir
    );
    assert.equal(initRes.status, 0, initRes.stderr);
    assert.equal(runGit(['status', '--porcelain'], dir).stdout.trim(), '', 'isolated init must leave zero git trace');

    const pilotPath = path.join(dir, '.vibe', 'workspace', 'AGENTS.pilot.md');
    // Simulate hand-written legacy router with NO version or custom-redlines markers
    const legacyText = '# Hand-written Legacy AGENTS\nCustom rule A\n';
    fs.writeFileSync(pilotPath, legacyText, 'utf8');

    const docOld = runVibe(['doctor'], dir);
    assert.match(docOld.stdout, /Root router template is outdated/);

    // Without --force, --router MUST refuse to overwrite legacy file (fixes P0 A-04)
    const refused = runVibe(['sync-packs', '--router'], dir);
    assert.notEqual(refused.status, 0);
    assert.match(refused.stderr, /Refusing to overwrite .*missing or malformed custom-redlines markers/);
    assert.equal(fs.readFileSync(pilotPath, 'utf8'), legacyText);

    // With --router --force, saves .bak backup and upgrades cleanly
    const forced = runVibe(['sync-packs', '--router', '--force'], dir);
    assert.equal(forced.status, 0, forced.stderr);
    assert.equal(fs.readFileSync(`${pilotPath}.bak`, 'utf8'), legacyText);

    // Now add custom redlines inside markers and simulate older version -> --router preserves them without --force
    let upgraded = fs.readFileSync(pilotPath, 'utf8');
    upgraded = upgraded.replace(/<!-- vibe-router-version: [^>]+ -->/, '<!-- vibe-router-version: 1.5.0 -->');
    upgraded = upgraded.replace(
      '<!-- vibe:custom-redlines:start -->\n<!-- vibe:custom-redlines:end -->',
      '<!-- vibe:custom-redlines:start -->\n7. **定制红线**：严禁修改 legacy_billing 表。\n<!-- vibe:custom-redlines:end -->'
    );
    fs.writeFileSync(pilotPath, upgraded, 'utf8');

    const safeSync = runVibe(['sync-packs', '--router'], dir);
    assert.equal(safeSync.status, 0, safeSync.stderr);
    assert.match(safeSync.stdout, /custom redlines preserved/);
    const finalText = fs.readFileSync(pilotPath, 'utf8');
    assert.match(finalText, new RegExp(`vibe-router-version: ${PKG.version.replace(/\./g, '\\.')}`));
    assert.match(finalText, /严禁修改 legacy_billing 表/);

    const docClean = runVibe(['doctor'], dir);
    assert.equal(docClean.status, 0);
    assert.match(docClean.stdout, /Summary: 0 error\(s\), 0 warning\(s\)\./);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('all 6 --type scenarios, annotated bullets, Chinese paths, high-risk glob, YAML edge cases, verify & export (A-03, B-03, B-06..B-08, C-01..C-03)', () => {
  const dir = makeTempGitRepo('vibe-types-');
  try {
    assert.equal(
      runVibe(
        [
          'init',
          '.',
          '--mode',
          'root',
          '--tools',
          'none',
          '--domains',
          'backend:backend-springboot:server,admin:web-vue:admin,mobile:mobile-flutter:flutter-app',
        ],
        dir
      ).status,
      0
    );

    // Write tricky standard YAML into backend/domain.yaml: 0-indent sequence + flow array + quoted command
    const backendYaml = path.join(dir, 'openspec', 'domains', 'backend', 'domain.yaml');
    fs.writeFileSync(
      backendYaml,
      [
        'id: "backend-springboot"',
        'name: "Backend"',
        'capabilities: ["server/database", "server/redis"]',
        'verify_commands:',
        '- "node -e \\"process.exit(0)\\""',
        'high_risk_patterns:',
        '- "application*.yml"',
      ].join('\n') + '\n',
      'utf8'
    );

    assert.equal(runGit(['add', '-A'], dir).status, 0);
    assert.equal(runGit(['commit', '-qm', 'init vibe'], dir).status, 0);

    // Reject empty Chinese-only slug & path traversal in --spec
    assert.notEqual(runVibe(['new', '中文名', '--domains', 'backend'], dir).status, 0);
    assert.notEqual(runVibe(['new', 'safe-slug', '--spec', '../../evil', '--domains', 'backend'], dir).status, 0);

    // Create all 6 types (incl. feat/L and multi-domain fix auto-bumping to M)
    for (const args of [
      ['new', 'feat-large', '--type', 'feat', '--size', 'L', '--domains', 'backend,admin', '--spec', 'orders'],
      ['new', 'bug-single', '--type', 'fix', '--domains', 'backend'],
      ['new', 'bug-multi', '--type', 'fix', '--domains', 'backend,admin'],
      ['new', 'perf-one', '--type', 'perf', '--domains', 'backend'],
      ['new', 'ref-one', '--type', 'refactor', '--domains', 'backend'],
      ['new', 'hot-one', '--type', 'hotfix', '--domains', 'backend'],
      ['new', 'spk-one', '--type', 'spike', '--domains', 'backend'],
    ]) {
      const r = runVibe(args, dir);
      assert.equal(r.status, 0, `vibe ${args.join(' ')} failed: ${r.stderr}`);
    }

    const st = runVibe(['status'], dir);
    assert.equal(st.status, 0);
    assert.match(st.stdout, /bug-single\s+\[fix\/S\][\s\S]*breaker: 0 \/ 2/, 'S-size fix must expose rca.md breaker status');
    assert.match(st.stdout, /bug-multi\s+\[fix\/M\]/, 'multi-domain fix must auto-bump default size to M');
    assert.match(st.stdout, /\[feat\/L\]/);
    assert.match(st.stdout, /\[hotfix\/S\]/);
    assert.match(st.stdout, /\[spike\/S\]/);

    // verify --run executes 0-indent YAML command cleanly
    const verRun = runVibe(['verify', 'bug-single', '--run'], dir);
    assert.equal(verRun.status, 0, verRun.stdout + verRun.stderr);
    assert.match(verRun.stdout, /\[PASS\] exit 0/);

    // Guardrail: annotated Do-Not-Touch under ### subheading + Chinese filename + secret on example.com line + basename high-risk glob
    const fixDir = path.join(
      dir,
      'openspec',
      'changes',
      fs.readdirSync(path.join(dir, 'openspec', 'changes')).find((n) => n.endsWith('-bug-single'))
    );
    const fixTasks = path.join(fixDir, 'tasks.md');
    fs.writeFileSync(
      fixTasks,
      fs
        .readFileSync(fixTasks, 'utf8')
        .replace(
          /## Allowed Scope[\s\S]*?## Do-Not-Touch[\s\S]*?## Review Focus/,
          [
            '## Allowed Scope',
            '### Backend',
            '- `server/`（仅限后端目录）',
            '',
            '## Do-Not-Touch',
            '### Protected Core',
            '- `server/core/`（核心底座严禁改动）',
            '',
            '## Review Focus',
          ].join('\n')
        ),
      'utf8'
    );
    const fakeKey = 'sk-' + 'AbCdEf1234567890GhIjKlMnOpQrStUv';
    fs.appendFileSync(path.join(dir, 'server', 'core', 'base.ts'), 'export const x = 2;\n');
    fs.writeFileSync(
      path.join(dir, 'server', 'src', '订单测试.ts'),
      `const url = "https://example.com"; const k = "${fakeKey}";\n`
    );
    fs.appendFileSync(path.join(dir, 'server', 'src', 'main', 'resources', 'application-prod.yml'), '# edit\n');
    fs.appendFileSync(path.join(dir, 'flutter-app', 'analysis_options.yaml'), '# tamper\n');

    const dcFix = runVibe(['diff-check', 'bug-single'], dir);
    assert.notEqual(dcFix.status, 0);
    assert.match(dcFix.stdout, /Do-Not-Touch Violations[\s\S]*server\/core\/base\.ts/);
    assert.match(dcFix.stdout, /Potential Secret Leaks Detected[\s\S]*订单测试\.ts/);
    assert.match(dcFix.stdout, /High-Risk Path Hits[\s\S]*application-prod\.yml/);
    assert.match(dcFix.stdout, /Linter \/ Compiler Guardrail Config Modified/);

    // Invalid --base ref MUST fail (not silently pass)
    assert.notEqual(runVibe(['diff-check', 'bug-single', '--base', 'no-such-branch-xyz'], dir).status, 0);

    // Clean working tree
    fs.unlinkSync(path.join(dir, 'server', 'src', '订单测试.ts'));
    assert.equal(runGit(['checkout', '--', '.'], dir).status, 0);

    // Archive gate: feat/L includes delta spec in context, blocks when delta spec has TODOs, merges after filled (R2-11)
    const ctxL = runVibe(['context', 'feat-large'], dir);
    assert.equal(ctxL.status, 0);
    assert.match(ctxL.stdout, /specs\/orders\/spec\.md/);
    const featLDir = path.join(
      dir,
      'openspec',
      'changes',
      fs.readdirSync(path.join(dir, 'openspec', 'changes')).find((n) => n.endsWith('-feat-large'))
    );
    checkAllBoxes(path.join(featLDir, 'tasks.md'));
    fillTodos(path.join(featLDir, 'verify.md'));
    const archLBlocked = runVibe(['archive', 'feat-large'], dir);
    assert.notEqual(archLBlocked.status, 0, 'feat/L archive must block on unfilled delta spec TODOs');
    assert.match(archLBlocked.stderr, /specs\/orders\/spec\.md still contains/);
    fillTodos(path.join(featLDir, 'specs', 'orders', 'spec.md'));
    const archL = runVibe(['archive', 'feat-large'], dir);
    assert.equal(archL.status, 0, archL.stderr);
    assert.equal(fs.existsSync(path.join(dir, 'openspec', 'specs', 'orders', 'spec.md')), true);
    assert.equal(
      fs.readdirSync(path.join(dir, 'openspec', 'specs', '_contracts')).some((f) => f.endsWith('-feat-large.md')),
      true
    );

    // Archive gate: refactor blocks on unchecked refactor.md checkboxes (C-02)
    const refDir = path.join(
      dir,
      'openspec',
      'changes',
      fs.readdirSync(path.join(dir, 'openspec', 'changes')).find((n) => n.endsWith('-ref-one'))
    );
    checkAllBoxes(path.join(refDir, 'tasks.md'));
    fillTodos(path.join(refDir, 'verify.md'));
    fillTodos(path.join(refDir, 'refactor.md'));
    const refFail = runVibe(['archive', 'ref-one'], dir);
    assert.notEqual(refFail.status, 0);
    assert.match(refFail.stderr, /refactor self-check incomplete/);
    checkAllBoxes(path.join(refDir, 'refactor.md'));
    assert.equal(runVibe(['archive', 'ref-one'], dir).status, 0);

    // Archive gate: deleting incident.md cannot bypass hotfix archive gate (B-08)
    const hotDir = path.join(
      dir,
      'openspec',
      'changes',
      fs.readdirSync(path.join(dir, 'openspec', 'changes')).find((n) => n.endsWith('-hot-one'))
    );
    fillTodos(path.join(hotDir, 'verify.md'));
    fs.unlinkSync(path.join(hotDir, 'incident.md'));
    // Note: without incident.md, metadata still parses Type: hotfix from verify.md
    const hotMissing = runVibe(['archive', 'hot-one'], dir);
    assert.notEqual(hotMissing.status, 0);
    assert.match(hotMissing.stderr, /missing required scenario document incident\.md/);

    // Archive gate: spike -> auto ADR (Proposed draft)
    const spkDir = path.join(
      dir,
      'openspec',
      'changes',
      fs.readdirSync(path.join(dir, 'openspec', 'changes')).find((n) => n.endsWith('-spk-one'))
    );
    fillTodos(path.join(spkDir, 'spike.md'));
    assert.equal(runVibe(['archive', 'spk-one'], dir).status, 0);
    const spkAdrName = fs.readdirSync(path.join(dir, 'openspec', 'adr')).find((f) => f.endsWith('-spk-one.md'));
    assert.ok(spkAdrName);
    assert.match(fs.readFileSync(path.join(dir, 'openspec', 'adr', spkAdrName), 'utf8'), /状态\*\*：Proposed/);

    // cmdExport: clean allowlist (no .git) & rejects self-subdirectory recursion (B-08)
    assert.notEqual(runVibe(['export', path.join(KIT_DIR, 'tmp-self-export')], KIT_DIR).status, 0);
    const expDest = path.join(os.tmpdir(), `vibe-exp-${Date.now()}`);
    try {
      const expRes = runVibe(['export', expDest], KIT_DIR);
      assert.equal(expRes.status, 0, expRes.stderr);
      assert.equal(fs.existsSync(path.join(expDest, '.git')), false, 'export must NOT copy .git');
      assert.equal(fs.existsSync(path.join(expDest, 'bin', 'vibe')), true);
      assert.equal(fs.existsSync(path.join(expDest, 'tests', 'e2e.mjs')), true);
    } finally {
      fs.rmSync(expDest, { recursive: true, force: true });
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('vibe hook: staged-blob secret check (immune to worktree edit), stripped PATH, git worktree, core.hooksPath (A-02, B-05, B-06)', () => {
  const dir = makeTempGitRepo('vibe-hook-');
  const wtDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vibe-wt-'));
  fs.rmSync(wtDir, { recursive: true, force: true });
  try {
    assert.equal(
      runVibe(['init', '.', '--mode', 'isolated', '--domains', 'backend:backend-node:server'], dir).status,
      0
    );

    const inst = runVibe(['hook', 'install'], dir);
    assert.equal(inst.status, 0, inst.stderr);
    assert.equal(runGit(['status', '--porcelain'], dir).stdout.trim(), '', 'hook install must be zero-trace');

    // A-02: Stage a secret, then CLEAN the working tree without re-staging -> commit MUST STILL BE BLOCKED
    // Also test stripped PATH (/usr/bin:/bin) simulating GUI Git clients (B-05)
    const fakeSecret = 'ghp_' + '1234567890abcdefghijklmnop';
    fs.writeFileSync(path.join(dir, 'server', 'src', 'app.ts'), `export const token = "${fakeSecret}";\n`);
    assert.equal(runGit(['add', 'server/src/app.ts'], dir).status, 0);
    fs.writeFileSync(path.join(dir, 'server', 'src', 'app.ts'), 'export const token = "cleaned-on-disk";\n');
    const badCommit = runGit(['commit', '-m', 'bypass attempt'], dir, { PATH: '/usr/bin:/bin' });
    assert.notEqual(badCommit.status, 0, 'pre-commit must scan STAGED blob and work under stripped PATH');
    assert.match(badCommit.stderr, /Potential secret leak/);

    // Re-stage clean file -> commit succeeds
    assert.equal(runGit(['add', 'server/src/app.ts'], dir).status, 0);
    assert.equal(runGit(['commit', '-m', 'clean change'], dir, { PATH: '/usr/bin:/bin' }).status, 0);

    // B-05: Git worktree isolated init + hook execution
    assert.equal(runGit(['worktree', 'add', '-b', 'wt-branch', wtDir], dir).status, 0);
    const wtInit = runVibe(['init', '.', '--mode', 'isolated', '--domains', 'backend:backend-node:server'], wtDir);
    assert.equal(wtInit.status, 0, wtInit.stderr);
    assert.equal(runGit(['status', '--porcelain'], wtDir).stdout.trim(), '', 'worktree isolated init must be zero-trace');
    assert.equal(runVibe(['hook', 'install', '--strict'], wtDir).status, 0);
    assert.equal(runVibe(['new', 'wt-spike', '--type', 'spike', '--domains', 'backend'], wtDir).status, 0);
    fs.writeFileSync(path.join(wtDir, 'server', 'src', 'app.ts'), 'export const poc = 1;\n');
    assert.equal(runGit(['add', 'server/src/app.ts'], wtDir).status, 0);
    const wtCommit = runGit(['commit', '-m', 'spike edit in worktree'], wtDir);
    assert.notEqual(wtCommit.status, 0, 'strict hook installed in worktree must block spike business commit');
    assert.match(wtCommit.stderr, /spike explore-only violation/);

    // Clean uninstall
    assert.equal(runVibe(['hook', 'uninstall'], dir).status, 0);

    // B-05: core.hooksPath protection (refuses overwriting managed .husky without --force)
    assert.equal(runGit(['config', 'core.hooksPath', '.husky'], dir).status, 0);
    const huskyRefuse = runVibe(['hook', 'install'], dir);
    assert.notEqual(huskyRefuse.status, 0);
    assert.match(huskyRefuse.stderr, /core\.hooksPath/);
  } finally {
    runGit(['worktree', 'remove', '--force', wtDir], dir);
    fs.rmSync(wtDir, { recursive: true, force: true });
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('install.sh: CLI-only default (zero global skill pollution), --global-skills opt-in, legacy cleanup, source overlap guard & uninstall (B-09)', () => {
  const fakeHome = fs.mkdtempSync(path.join(os.tmpdir(), 'vibe-home-'));
  const freshHome = fs.mkdtempSync(path.join(os.tmpdir(), 'vibe-freshhome-'));
  const overlapHome = fs.mkdtempSync(path.join(os.tmpdir(), 'vibe-overlaphome-'));
  try {
    // P2-1: contradictory --global-skills --uninstall rejected
    const badCombo = spawnSync('bash', [path.join(KIT_DIR, 'install.sh'), '--global-skills', '--uninstall'], {
      cwd: KIT_DIR,
      encoding: 'utf8',
      env: { ...process.env, HOME: freshHome },
    });
    assert.notEqual(badCombo.status, 0);

    // Fresh HOME: default install must NOT create ~/.agents/skills
    const freshInst = spawnSync('bash', [path.join(KIT_DIR, 'install.sh')], {
      cwd: KIT_DIR,
      encoding: 'utf8',
      env: { ...process.env, HOME: freshHome },
    });
    assert.equal(freshInst.status, 0, freshInst.stdout + freshInst.stderr);
    assert.equal(fs.lstatSync(path.join(freshHome, '.local', 'bin', 'vibe')).isSymbolicLink(), true);
    assert.throws(() => fs.lstatSync(path.join(freshHome, '.agents', 'skills')));

    // P0-1: ~/.agents/skills -> KIT_DIR/skills must NEVER destroy kit source on --global-skills --force
    fs.mkdirSync(path.join(overlapHome, '.agents'), { recursive: true });
    fs.symlinkSync(path.join(KIT_DIR, 'skills'), path.join(overlapHome, '.agents', 'skills'));
    const overlapInst = spawnSync('bash', [path.join(KIT_DIR, 'install.sh'), '--global-skills', '--force'], {
      cwd: KIT_DIR,
      encoding: 'utf8',
      env: { ...process.env, HOME: overlapHome },
    });
    assert.equal(overlapInst.status, 0, overlapInst.stdout + overlapInst.stderr);
    assert.match(overlapInst.stderr, /overlapping kit source/);
    assert.equal(fs.lstatSync(path.join(KIT_DIR, 'skills', 'workflow-grill')).isSymbolicLink(), false);
    assert.equal(fs.existsSync(path.join(KIT_DIR, 'skills', 'workflow-grill', 'SKILL.md')), true);

    // Symlinked ~/.agents/skills (common with dotfiles/Stow/Nix) — previously crashed Bash 3.2 set -u
    const realSkills = path.join(fakeHome, 'dotfiles-skills');
    fs.mkdirSync(realSkills, { recursive: true });
    fs.mkdirSync(path.join(realSkills, 'my-personal-skill'), { recursive: true });
    fs.writeFileSync(path.join(realSkills, 'my-personal-skill', 'SKILL.md'), '# personal\n');
    fs.mkdirSync(path.join(fakeHome, '.agents'), { recursive: true });
    fs.symlinkSync(realSkills, path.join(fakeHome, '.agents', 'skills'));

    // Default install: CLI only, ZERO global skills installed
    const instDefault = spawnSync('bash', [path.join(KIT_DIR, 'install.sh')], {
      cwd: KIT_DIR,
      encoding: 'utf8',
      env: { ...process.env, HOME: fakeHome },
    });
    assert.equal(instDefault.status, 0, instDefault.stdout + instDefault.stderr);
    assert.equal(fs.lstatSync(path.join(fakeHome, '.local', 'bin', 'vibe')).isSymbolicLink(), true);
    assert.throws(() => fs.lstatSync(path.join(realSkills, 'workflow-scenario')));
    assert.equal(fs.existsSync(path.join(realSkills, 'my-personal-skill', 'SKILL.md')), true);

    // Explicit --global-skills opt-in links all skills globally
    const instGlobal = spawnSync('bash', [path.join(KIT_DIR, 'install.sh'), '--global-skills'], {
      cwd: KIT_DIR,
      encoding: 'utf8',
      env: { ...process.env, HOME: fakeHome },
    });
    assert.equal(instGlobal.status, 0, instGlobal.stdout + instGlobal.stderr);
    assert.equal(fs.lstatSync(path.join(realSkills, 'workflow-scenario')).isSymbolicLink(), true);

    // Non-tautological --uninstall test: removes BOTH CLI AND active global skill symlinks
    const uninst = spawnSync('bash', [path.join(KIT_DIR, 'install.sh'), '--uninstall'], {
      cwd: KIT_DIR,
      encoding: 'utf8',
      env: { ...process.env, HOME: fakeHome },
    });
    assert.equal(uninst.status, 0, uninst.stdout + uninst.stderr);
    assert.throws(() => fs.lstatSync(path.join(fakeHome, '.local', 'bin', 'vibe')));
    assert.throws(() => fs.lstatSync(path.join(realSkills, 'workflow-scenario')));
    assert.equal(fs.existsSync(path.join(realSkills, 'my-personal-skill', 'SKILL.md')), true);

    // Re-install global then run default install to prove legacy cleanup while keeping personal skill
    assert.equal(
      spawnSync('bash', [path.join(KIT_DIR, 'install.sh'), '--global-skills'], {
        cwd: KIT_DIR,
        encoding: 'utf8',
        env: { ...process.env, HOME: fakeHome },
      }).status,
      0
    );
    const instClean = spawnSync('bash', [path.join(KIT_DIR, 'install.sh')], {
      cwd: KIT_DIR,
      encoding: 'utf8',
      env: { ...process.env, HOME: fakeHome },
    });
    assert.equal(instClean.status, 0, instClean.stdout + instClean.stderr);
    assert.throws(() => fs.lstatSync(path.join(realSkills, 'workflow-scenario')));
    assert.equal(fs.existsSync(path.join(realSkills, 'my-personal-skill', 'SKILL.md')), true);

    // R2-17: Broken symlinked ~/.agents/skills must warn and not crash mkdir -p
    fs.rmSync(realSkills, { recursive: true, force: true });
    const brokenInst = spawnSync('bash', [path.join(KIT_DIR, 'install.sh'), '--global-skills'], {
      cwd: KIT_DIR,
      encoding: 'utf8',
      env: { ...process.env, HOME: fakeHome },
    });
    assert.equal(brokenInst.status, 0, brokenInst.stdout + brokenInst.stderr);
    assert.match(brokenInst.stderr, /Skipping broken symlink/);
  } finally {
    fs.rmSync(fakeHome, { recursive: true, force: true });
    fs.rmSync(freshHome, { recursive: true, force: true });
    fs.rmSync(overlapHome, { recursive: true, force: true });
  }
});

test('round-2 adversarial regressions: R2-01..R2-15 (rm/mv hook, trailing-slash glob, multi-secret line, mangled markers, traversal, strict parseArgs)', () => {
  const dir = makeTempGitRepo('vibe-r2-');
  try {
    // R2-06: strict parseArgs rejects missing flag values & unknown flags without crashing or creating ./-f
    const missVal = runVibe(['status', '--workspace'], dir);
    assert.notEqual(missVal.status, 0);
    assert.match(missVal.stderr, /requires a value/);
    assert.doesNotMatch(missVal.stderr, /TypeError/);
    const emptyVal = runVibe(['status', '--workspace', ''], dir);
    assert.notEqual(emptyVal.status, 0);
    assert.match(emptyVal.stderr, /requires a value/);
    const badFlag = runVibe(['init', '--forse', dir], os.tmpdir());
    assert.notEqual(badFlag.status, 0);
    assert.match(badFlag.stderr, /Unknown option "--forse"/);
    const badShort = runVibe(['init', '-f', dir], os.tmpdir());
    assert.notEqual(badShort.status, 0);
    assert.match(badShort.stderr, /Unknown short option "-f"/);

    assert.equal(
      runVibe(
        [
          'init',
          '.',
          '--mode',
          'root',
          '--tools',
          'none',
          '--domains',
          'backend:backend-node:server,admin:web-vue:admin,mobile:mobile-flutter:flutter-app',
        ],
        dir
      ).status,
      0
    );
    // R2-10: adr/_template.md landed automatically
    assert.equal(fs.existsSync(path.join(dir, 'openspec', 'adr', '_template.md')), true);
    assert.equal(runGit(['add', '-A'], dir).status, 0);
    assert.equal(runGit(['commit', '-qm', 'init vibe'], dir).status, 0);

    // R2-05: path traversal in resolveChangeDir blocked
    const trav = runVibe(['archive', '../domains', '--force'], dir);
    assert.notEqual(trav.status, 0);
    assert.match(trav.stderr, /Invalid change id/);
    assert.equal(fs.existsSync(path.join(dir, 'openspec', 'domains')), true);
    assert.notEqual(runVibe(['archive', 'archive', '--force'], dir).status, 0);

    // R2-04: mangled end marker on versioned AGENTS.md refuses --router without --force
    const agentsPath = path.join(dir, 'AGENTS.md');
    const origAgents = fs.readFileSync(agentsPath, 'utf8');
    fs.writeFileSync(
      agentsPath,
      origAgents.replace('<!-- vibe:custom-redlines:end -->', '7. Custom Rule Surviving'),
      'utf8'
    );
    const mangledRefuse = runVibe(['sync-packs', '--router'], dir);
    assert.notEqual(mangledRefuse.status, 0);
    assert.match(mangledRefuse.stderr, /missing or malformed custom-redlines markers/);
    // Duplicate custom-redlines blocks must also refuse without --force (never silently drop block 2)
    fs.writeFileSync(
      agentsPath,
      origAgents.replace(
        '<!-- vibe:custom-redlines:start -->\n<!-- vibe:custom-redlines:end -->',
        '<!-- vibe:custom-redlines:start -->\n7. Rule A\n<!-- vibe:custom-redlines:end -->\n<!-- vibe:custom-redlines:start -->\n8. Rule B\n<!-- vibe:custom-redlines:end -->'
      ),
      'utf8'
    );
    const dupBlockRefuse = runVibe(['sync-packs', '--router'], dir);
    assert.notEqual(dupBlockRefuse.status, 0);
    assert.match(dupBlockRefuse.stderr, /missing or malformed custom-redlines markers/);
    fs.writeFileSync(agentsPath, origAgents, 'utf8');

    // R2-15: duplicate --domains backend,backend deduplicates so fix stays S
    const dupFix = runVibe(['new', 'dup-fix', '--type', 'fix', '--domains', 'backend,backend'], dir);
    assert.equal(dupFix.status, 0, dupFix.stderr);
    assert.match(dupFix.stdout, /Size: S/);

    // R2-12 & R2-13: mobile-only context suggests mobile caps & unknown --domain fails
    assert.equal(runVibe(['new', 'mob-ui', '--type', 'feat', '--size', 'S', '--domains', 'mobile'], dir).status, 0);
    const mobCtx = runVibe(['context', 'mob-ui'], dir);
    assert.equal(mobCtx.status, 0);
    assert.match(mobCtx.stdout, /--cap mobile\//);
    assert.doesNotMatch(mobCtx.stdout, /--cap server\/database/);
    assert.notEqual(runVibe(['context', 'mob-ui', '--domain', 'nonexistent'], dir).status, 0);

    // Clean up extra changes so strict hook runs single-change enforcement cleanly
    const changesDir = path.join(dir, 'openspec', 'changes');
    for (const d of fs.readdirSync(changesDir)) {
      if (d !== 'archive') fs.rmSync(path.join(changesDir, d), { recursive: true, force: true });
    }
    assert.equal(runVibe(['new', 'guard-test', '--type', 'feat', '--size', 'S', '--domains', 'backend'], dir).status, 0);
    const guardDir = path.join(
      changesDir,
      fs.readdirSync(changesDir).find((n) => n.endsWith('-guard-test'))
    );
    const guardTasks = path.join(guardDir, 'tasks.md');
    // R2-02 + R2-14: trailing-slash glob AND multi-backtick labeled Do-Not-Touch bullet
    fs.writeFileSync(
      guardTasks,
      fs
        .readFileSync(guardTasks, 'utf8')
        .replace(
          /## Do-Not-Touch[\s\S]*?## Review Focus/,
          [
            '## Do-Not-Touch',
            '- **核心禁改**: `server/**/core/`、`admin/src/main.ts`',
            '',
            '## Review Focus',
          ].join('\n')
        ),
      'utf8'
    );

    // R2-03: multiple secrets on one line (example followed by real key) MUST be caught
    const realKey = 'sk-' + 'REAL9876543210abcdefghijklmno';
    const exKey = 'sk-' + 'example_placeholder_1234567890';
    fs.writeFileSync(
      path.join(dir, 'server', 'src', 'a -> b.ts'),
      `export const cfg = { dev: "${exKey}", prod: "${realKey}" };\n`
    );
    fs.appendFileSync(path.join(dir, 'server', 'core', 'base.ts'), 'export const x = 2;\n');
    const dcR2 = runVibe(['diff-check', 'guard-test'], dir);
    assert.notEqual(dcR2.status, 0);
    assert.match(dcR2.stdout, /Potential Secret Leaks Detected[\s\S]*a -> b\.ts/);
    assert.match(dcR2.stdout, /Do-Not-Touch Violations[\s\S]*server\/core\/base\.ts/);
    fs.unlinkSync(path.join(dir, 'server', 'src', 'a -> b.ts'));
    assert.equal(runGit(['checkout', '--', '.'], dir).status, 0);

    // R2-01: strict hook blocks BOTH `git rm` AND `git mv` of a Do-Not-Touch file
    assert.equal(runVibe(['hook', 'install', '--strict'], dir).status, 0);
    assert.equal(runGit(['rm', '-q', 'server/core/base.ts'], dir).status, 0);
    const rmCommit = runGit(['commit', '-m', 'delete protected file'], dir);
    assert.notEqual(rmCommit.status, 0, 'strict hook must block git rm of Do-Not-Touch file');
    assert.match(rmCommit.stderr, /Do-Not-Touch/);
    assert.equal(runGit(['reset', '--hard', 'HEAD'], dir).status, 0);

    assert.equal(runGit(['mv', 'server/core/base.ts', 'server/src/moved.ts'], dir).status, 0);
    const mvCommit = runGit(['commit', '-m', 'rename protected file'], dir);
    assert.notEqual(mvCommit.status, 0, 'strict hook must block git mv of Do-Not-Touch file');
    assert.match(mvCommit.stderr, /Do-Not-Touch/);
    assert.equal(runGit(['reset', '--hard', 'HEAD'], dir).status, 0);
    assert.equal(runVibe(['hook', 'uninstall'], dir).status, 0);

    // R2-13: deleting tasks.md cannot bypass feat archive
    fillTodos(path.join(guardDir, 'verify.md'));
    fs.unlinkSync(guardTasks);
    const missTasks = runVibe(['archive', 'guard-test'], dir);
    assert.notEqual(missTasks.status, 0);
    assert.match(missTasks.stderr, /missing required tasks\.md/);

    // R2-15: export into regular file fails cleanly
    const regFile = path.join(dir, 'not-a-dir.txt');
    fs.writeFileSync(regFile, 'x');
    assert.notEqual(runVibe(['export', regFile], KIT_DIR).status, 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('round-3 adversarial regressions: R3-CLI-01..R3-CLI-14 (typechange, staged diff-check, --base injection, globs, bullets, flags, sub-ws, yaml, secrets)', () => {
  const dir = makeTempGitRepo('vibe-r3-');
  const nonGitDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vibe-nongit-'));
  const subParent = fs.mkdtempSync(path.join(os.tmpdir(), 'vibe-subws-'));
  try {
    // R3-CLI-09 & R3-CLI-13: strict init validation (file target, bad --tools, duplicate alias, empty relPath, empty spec)
    const regTarget = path.join(dir, 'server', 'src', 'app.ts');
    assert.notEqual(runVibe(['init', regTarget, '--auto'], dir).status, 0);
    assert.notEqual(runVibe(['init', dir, '--auto', '--tools', 'claude,cursro'], dir).status, 0);
    assert.notEqual(runVibe(['init', dir, '--domains', 'web:web-vue:a,web:web-react:b'], dir).status, 0);
    assert.notEqual(runVibe(['init', dir, '--domains', 'backend:backend-node:'], dir).status, 0);
    assert.notEqual(runVibe(['init', dir, '--domains', ' , '], dir).status, 0);

    // R3-CLI-08: newline YAML injection in --name escapes cleanly on one line
    const initRes = runVibe(
      [
        'init',
        '.',
        '--mode',
        'root',
        '--tools',
        'none',
        '--name',
        "Bob's App\nworkspace_mode: evil",
        '--domains',
        'backend:backend-node:server,admin:web-vue:admin',
      ],
      dir
    );
    assert.equal(initRes.status, 0, initRes.stderr);
    const cfgRaw = fs.readFileSync(path.join(dir, 'openspec', 'config.yaml'), 'utf8');
    assert.doesNotMatch(cfgRaw, /^workspace_mode:\s*evil/m, 'newline in --name must not inject YAML keys');
    assert.equal(runGit(['add', '-A'], dir).status, 0);
    assert.equal(runGit(['commit', '-qm', 'init r3'], dir).status, 0);

    // R3-CLI-06: per-command flag validation catches --domain vs --domains swap with hint
    const wrongFlagNew = runVibe(['new', 'fix-auth', '--type', 'fix', '--domain', 'backend'], dir);
    assert.notEqual(wrongFlagNew.status, 0);
    assert.match(wrongFlagNew.stderr, /Did you mean "--domains"\?/);
    const wrongFlagCtx = runVibe(['context', 'fix-auth', '--domains', 'backend'], dir);
    assert.notEqual(wrongFlagCtx.status, 0);
    assert.match(wrongFlagCtx.stderr, /Did you mean "--domain"\?/);

    // R3-CLI-08: empty YAML scalar root_agents_path: does not crash vibe doctor
    const cfgPath = path.join(dir, 'openspec', 'config.yaml');
    const savedCfg = fs.readFileSync(cfgPath, 'utf8');
    fs.writeFileSync(cfgPath, savedCfg.replace(/root_agents_path:.*/, 'root_agents_path:'), 'utf8');
    const docEmptyScalar = runVibe(['doctor'], dir);
    assert.equal(docEmptyScalar.status, 0, docEmptyScalar.stderr);
    fs.writeFileSync(cfgPath, savedCfg, 'utf8');

    // R3-CLI-14: sync-packs --router refuses mangled markers BEFORE mutating adr/_template.md
    const adrTpl = path.join(dir, 'openspec', 'adr', '_template.md');
    const agentsPath = path.join(dir, 'AGENTS.md');
    const savedAgents = fs.readFileSync(agentsPath, 'utf8');
    fs.unlinkSync(adrTpl);
    fs.writeFileSync(agentsPath, '# broken router without markers\n', 'utf8');
    const preFail = runVibe(['sync-packs', '--router'], dir);
    assert.notEqual(preFail.status, 0);
    assert.equal(fs.existsSync(adrTpl), false, 'sync-packs --router must fail before creating adr/_template.md');
    fs.writeFileSync(agentsPath, savedAgents, 'utf8');
    assert.equal(runVibe(['sync-packs'], dir).status, 0);
    assert.equal(fs.existsSync(adrTpl), true);

    // R3-CLI-10: modifying .gitignore during a spike MUST fail diff-check
    assert.equal(runVibe(['new', 'eval-cache', '--type', 'spike', '--domains', 'backend'], dir).status, 0);
    fs.writeFileSync(path.join(dir, '.gitignore'), 'tmp/\n');
    const spikeGitignore = runVibe(['diff-check', 'eval-cache'], dir);
    assert.notEqual(spikeGitignore.status, 0, '.gitignore must not bypass spike explore-only gate');
    assert.match(spikeGitignore.stdout, /\.gitignore/);
    fs.unlinkSync(path.join(dir, '.gitignore'));
    const changesDir = path.join(dir, 'openspec', 'changes');
    for (const d of fs.readdirSync(changesDir)) {
      if (d !== 'archive') fs.rmSync(path.join(changesDir, d), { recursive: true, force: true });
    }

    // Create a feat change to test R3-CLI-01..06 & R3-CLI-11
    assert.equal(runVibe(['new', 'r3-checks', '--type', 'feat', '--size', 'S', '--domains', 'backend'], dir).status, 0);
    const chDir = path.join(
      changesDir,
      fs.readdirSync(changesDir).find((n) => n.endsWith('-r3-checks'))
    );
    const tasksPath = path.join(chDir, 'tasks.md');

    // R3-CLI-06: vibe verify --domain <unknown> --run fails instead of exiting 0
    const badVerify = runVibe(['verify', 'r3-checks', '--domain', 'backned', '--run'], dir);
    assert.notEqual(badVerify.status, 0);
    assert.match(badVerify.stderr, /Unknown domain "backned"/);

    // R3-CLI-03: --base option injection blocked & creates no output file
    const pwnOut = path.join(os.tmpdir(), `vibe-pwn-${Date.now()}`);
    const injRes = runVibe(['diff-check', 'r3-checks', `--base=--output=${pwnOut}`], dir);
    assert.notEqual(injRes.status, 0);
    assert.match(injRes.stderr, /Invalid --base ref/);
    assert.equal(fs.existsSync(`${pwnOut}...HEAD`), false);

    // R3-CLI-03: diff-check outside any Git repo fails instead of silent PASS
    assert.equal(runVibe(['init', '.', '--mode', 'root', '--tools', 'none', '--domains', 'app:generic:.'], nonGitDir).status, 0);
    assert.equal(runVibe(['new', 'nogit-ch', '--type', 'feat', '--size', 'S'], nonGitDir).status, 0);
    const nonGitDc = runVibe(['diff-check', 'nogit-ch'], nonGitDir);
    assert.notEqual(nonGitDc.status, 0);
    assert.match(nonGitDc.stderr, /No Git repository found/);

    // R3-CLI-04 & R3-CLI-05: leading-slash Do-Not-Touch, * list marker, outer-annotation stripping, dir/* non-recursive, Next.js (group) preserved
    fs.mkdirSync(path.join(dir, 'server', 'src', 'nested'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'app', '(auth)', '[id]'), { recursive: true });
    fs.writeFileSync(
      tasksPath,
      [
        '# Tasks: r3-checks',
        '',
        '- **Change ID**: `r3-checks`',
        '- **Type**: `feat`',
        '- **Size**: `S`',
        '- **Domains**: `backend`',
        '',
        '## Allowed Scope',
        '* `server/src/*`（禁止修改 `.` 根目录与 `admin/`）',
        '1. `app/(auth)/[id]/page.tsx`',
        '',
        '## Do-Not-Touch',
        '* `/server/core/`（仅可在 `server/src/app.ts` 引用）',
        '',
        '## Review Focus',
        '- none',
      ].join('\n'),
      'utf8'
    );
    fs.writeFileSync(path.join(dir, 'server', 'src', 'app.ts'), 'export const ok = 2;\n'); // allowed by server/src/*
    fs.writeFileSync(path.join(dir, 'server', 'src', 'nested', 'deep.ts'), 'export const d = 1;\n'); // MUST NOT match server/src/*
    fs.writeFileSync(path.join(dir, 'server', 'core', 'base.ts'), 'export const core = 2;\n'); // MUST hit /server/core/
    fs.writeFileSync(path.join(dir, 'app', '(auth)', '[id]', 'page.tsx'), 'export default null;\n'); // MUST match Next.js path
    const scopeRes = runVibe(['diff-check', 'r3-checks'], dir);
    assert.notEqual(scopeRes.status, 0);
    assert.match(scopeRes.stdout, /Do-Not-Touch Violations[\s\S]*server\/core\/base\.ts/);
    assert.doesNotMatch(scopeRes.stdout, /Do-Not-Touch Violations[\s\S]*server\/src\/app\.ts/);
    assert.match(scopeRes.stdout, /Out of Allowed Scope[\s\S]*server\/src\/nested\/deep\.ts/);
    assert.doesNotMatch(scopeRes.stdout, /Out of Allowed Scope[\s\S]*app\/\(auth\)\/\[id\]\/page\.tsx/);
    assert.equal(runGit(['checkout', '--', '.'], dir).status, 0);
    fs.rmSync(path.join(dir, 'server', 'src', 'nested'), { recursive: true, force: true });
    fs.rmSync(path.join(dir, 'app'), { recursive: true, force: true });

    // R3-CLI-02 & R3-CLI-11: staged-only secret caught by diff-check even when worktree is clean + modern secret patterns
    const ghPat = 'github_' + 'pat_11ABCDEF0123456789_abcdefghijklmnop';
    const aliKey = 'LT' + 'AI5tAbCdEfGhIjKlMnOpQr';
    const dbUri = 'postgres' + '://admin:RealProdPass99@db.prod.internal:5432/app';
    const safeDbUri = 'postgres' + '://admin:RealProdPass99@localhost:5432/app';
    const stagedTarget = path.join(dir, 'server', 'src', 'app.ts');
    const origApp = fs.readFileSync(stagedTarget, 'utf8');
    fs.writeFileSync(
      stagedTarget,
      `export const s = ["${ghPat}", "${aliKey}", "${dbUri}", "${safeDbUri}"];\n`
    );
    assert.equal(runGit(['add', 'server/src/app.ts'], dir).status, 0);
    // Clean worktree file while secret stays staged in index!
    fs.writeFileSync(stagedTarget, origApp);
    const stagedDc = runVibe(['diff-check', 'r3-checks'], dir);
    assert.notEqual(stagedDc.status, 0, 'diff-check must catch secrets staged in Git index even if worktree is clean');
    assert.match(stagedDc.stdout, /GitHub Token.*\[staged\]/);
    assert.match(stagedDc.stdout, /Alibaba Cloud AccessKey.*\[staged\]/);
    assert.match(stagedDc.stdout, /Database URI with Password.*\[staged\]/);
    assert.equal(runGit(['reset', '--hard', 'HEAD'], dir).status, 0);

    // R3-CLI-01 & R3-CLI-12: broken symlink hook refusal/force-replace + Git typechange (T) secret block
    const hookFile = path.join(dir, '.git', 'hooks', 'pre-commit');
    fs.symlinkSync(path.join(dir, 'nonexistent-hook-target'), hookFile);
    assert.notEqual(runVibe(['hook', 'install', '--strict'], dir).status, 0, 'must refuse broken symlink without --force');
    assert.equal(runVibe(['hook', 'install', '--strict', '--force'], dir).status, 0);
    // Track a symlink, then replace it with a regular file containing a secret (Git status T = typechange)
    fs.symlinkSync('app.ts', path.join(dir, 'server', 'src', 'link.ts'));
    assert.equal(runGit(['add', 'server/src/link.ts'], dir).status, 0);
    assert.equal(runGit(['commit', '--no-verify', '-qm', 'track symlink'], dir).status, 0);
    fs.unlinkSync(path.join(dir, 'server', 'src', 'link.ts'));
    const stripeKey = 'sk_' + 'live_REAL9876543210abcdefghijkl';
    fs.writeFileSync(path.join(dir, 'server', 'src', 'link.ts'), `export const k = "${stripeKey}";\n`);
    assert.equal(runGit(['add', 'server/src/link.ts'], dir).status, 0);
    const tcCommit = runGit(['commit', '-m', 'typechange with secret'], dir);
    assert.notEqual(tcCommit.status, 0, 'pre-commit hook must scan Git typechange (T) staged blobs');
    assert.match(tcCommit.stderr, /Stripe Live Key/);
    assert.equal(runGit(['reset', '--hard', 'HEAD'], dir).status, 0);
    assert.equal(runVibe(['hook', 'uninstall'], dir).status, 0);

    // R3-CLI-07 & R3-CLI-13: subdirectory workspace hook mapping + --mode isolated --git-exclude=false
    assert.equal(runGit(['init', '-q'], subParent).status, 0);
    assert.equal(runGit(['config', 'user.email', 'test@example.com'], subParent).status, 0);
    assert.equal(runGit(['config', 'user.name', 'Test'], subParent).status, 0);
    const pkgDir = path.join(subParent, 'packages', 'app');
    fs.mkdirSync(path.join(pkgDir, 'src'), { recursive: true });
    fs.mkdirSync(path.join(pkgDir, 'core'), { recursive: true });
    fs.writeFileSync(path.join(pkgDir, 'src', 'index.ts'), 'export const a = 1;\n');
    fs.writeFileSync(path.join(pkgDir, 'core', 'base.ts'), 'export const b = 1;\n');
    assert.equal(runGit(['add', '-A'], subParent).status, 0);
    assert.equal(runGit(['commit', '-qm', 'init parent'], subParent).status, 0);
    assert.equal(
      runVibe(['init', '.', '--mode', 'isolated', '--git-exclude=false', '--domains', 'app:generic:.'], pkgDir).status,
      0
    );
    const excludeFile = path.join(subParent, '.git', 'info', 'exclude');
    const excludeTxt = fs.existsSync(excludeFile) ? fs.readFileSync(excludeFile, 'utf8') : '';
    assert.doesNotMatch(excludeTxt, /\.vibe\//, '--git-exclude=false must skip writing .git/info/exclude');
    assert.equal(runVibe(['new', 'sub-ws', '--type', 'feat', '--size', 'S'], pkgDir).status, 0);
    const subChRoot = path.join(pkgDir, '.vibe', 'workspace', 'changes');
    const subChDir = path.join(subChRoot, fs.readdirSync(subChRoot).find((n) => n.endsWith('-sub-ws')));
    fs.writeFileSync(
      path.join(subChDir, 'tasks.md'),
      '# Tasks\n- **Type**: `feat`\n- **Size**: `S`\n- **Domains**: `app`\n## Allowed Scope\n- `src/`\n## Do-Not-Touch\n- `core/`\n'
    );
    assert.equal(runVibe(['hook', 'install', '--strict'], pkgDir).status, 0);
    fs.writeFileSync(path.join(pkgDir, 'core', 'base.ts'), 'export const b = 2;\n');
    assert.equal(runGit(['add', 'packages/app/core/base.ts'], subParent).status, 0);
    const subBlock = runGit(['commit', '-m', 'touch sub-ws protected core'], subParent);
    assert.notEqual(subBlock.status, 0, 'subdirectory workspace strict hook must block Do-Not-Touch core/');
    assert.match(subBlock.stderr, /Do-Not-Touch/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
    fs.rmSync(nonGitDir, { recursive: true, force: true });
    fs.rmSync(subParent, { recursive: true, force: true });
  }
});

test('round-4 adversarial regressions: DB URI templates, Redis AUTH, sibling/sub-ws hook, ../ glob containment, YAML single-quote escapes', () => {
  const dir = makeTempGitRepo('vibe-r4-');
  const multiRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'vibe-r4-multi-'));
  const uncreatedDir = path.join(os.tmpdir(), `vibe-r4-nocreate-${Date.now()}`);
  try {
    // P2-3: invalid --tools fails BEFORE creating targetDir on disk
    assert.notEqual(runVibe(['init', uncreatedDir, '--tools', 'claude,invalid'], dir).status, 0);
    assert.equal(fs.existsSync(uncreatedDir), false, 'init must not create targetDir when validation fails');

    assert.equal(
      runVibe(['init', '.', '--mode', 'root', '--tools', 'none', '--domains', 'backend:backend-node:server'], dir).status,
      0
    );
    assert.equal(runGit(['add', '-A'], dir).status, 0);
    assert.equal(runGit(['commit', '-qm', 'init r4'], dir).status, 0);

    // P1-5: YAML single-quoted '' escape preserves # inside value & commas/brackets in flow arrays
    const cfgPath = path.join(dir, 'openspec', 'config.yaml');
    const savedCfg = fs.readFileSync(cfgPath, 'utf8');
    fs.writeFileSync(
      cfgPath,
      savedCfg.replace(/project_name:.*/, "project_name: 'Bob''s #1 App' # trailing comment"),
      'utf8'
    );
    const docSq = runVibe(['doctor'], dir);
    assert.equal(docSq.status, 0, docSq.stderr);
    assert.match(docSq.stdout, /Bob's #1 App/);
    // Also test '' inside domain.yaml verify_commands
    const domYamlPath = path.join(dir, 'openspec', 'domains', 'backend', 'domain.yaml');
    const savedDomYaml = fs.readFileSync(domYamlPath, 'utf8');
    fs.writeFileSync(
      domYamlPath,
      savedDomYaml.replace(/verify_commands:[\s\S]*?high_risk_patterns:/, "verify_commands:\n  - 'node -e \"console.log(1)\" # keep'\nhigh_risk_patterns:"),
      'utf8'
    );
    assert.equal(runVibe(['new', 'r4-check', '--type', 'feat', '--size', 'S', '--domains', 'backend'], dir).status, 0);
    const verifySq = runVibe(['verify', 'r4-check', '--run'], dir);
    assert.equal(verifySq.status, 0, verifySq.stderr);
    fs.writeFileSync(cfgPath, savedCfg, 'utf8');
    fs.writeFileSync(domYamlPath, savedDomYaml, 'utf8');

    // P1-1, P1-2, P2-6: Env-var/template DB URIs & CSS sk- classes pass; username-less Redis AUTH & real $ pass caught
    const appFile = path.join(dir, 'server', 'src', 'app.ts');
    const origApp = fs.readFileSync(appFile, 'utf8');
    fs.writeFileSync(
      appFile,
      [
        'export const t1 = "postgres://user:${DB_PASSWORD}@prod-db.internal:5432/app";',
        'export const t2 = "postgresql://app:$POSTGRES_PASSWORD@db.prod.svc:5432/main";',
        'export const t3 = "postgres://admin:<password>@db.prod.internal:5432/app";',
        'export const t4 = "mysql://app:{{DB_PASSWORD}}@db.internal:3306/app";',
        'export const css = "sk-loading-skeleton-avatar sk-chasing-dots-spinner-animation";',
      ].join('\n')
    );
    const cleanTmpl = runVibe(['diff-check', 'r4-check'], dir);
    assert.equal(cleanTmpl.status, 0, `Template DB URIs and CSS sk- classes must NOT false-positive:\n${cleanTmpl.stdout}`);

    const redisLeak = 'rediss' + '://:RealSecretPass123@r-bp1abc.redis.rds.aliyuncs.com:6379/0';
    const pgDollarLeak = 'postgres' + '://admin:Real$Pass99@db.prod.internal:5432/app';
    fs.writeFileSync(appFile, `export const r = "${redisLeak}";\nexport const p = "${pgDollarLeak}";\n`);
    const leakRes = runVibe(['diff-check', 'r4-check'], dir);
    assert.notEqual(leakRes.status, 0, 'username-less Redis AUTH URI and real $ password MUST be caught');
    assert.match(leakRes.stdout, /app\.ts:1.*Database URI with Password/);
    assert.match(leakRes.stdout, /app\.ts:2.*Database URI with Password/);
    fs.writeFileSync(appFile, origApp);

    // P2-5: single ASCII hyphen " - " annotation stripped & multiline HTML comment does not leak bullets
    const changesRoot = path.join(dir, 'openspec', 'changes');
    const chDir = path.join(changesRoot, fs.readdirSync(changesRoot).find((n) => n.endsWith('-r4-check')));
    fs.writeFileSync(
      path.join(chDir, 'tasks.md'),
      [
        '# Tasks',
        '- **Type**: `feat`',
        '- **Size**: `S`',
        '- **Domains**: `backend`',
        '## Allowed Scope',
        '- `server/src/` - see `docs/other.md`',
        '## Do-Not-Touch',
        '<!--',
        '- `server/src/app.ts`',
        '-->',
      ].join('\n')
    );
    fs.writeFileSync(appFile, 'export const ok = 3;\n');
    const p25Res = runVibe(['diff-check', 'r4-check'], dir);
    assert.equal(p25Res.status, 0, `Multiline comment must not leak Do-Not-Touch:\n${p25Res.stdout}`);
    fs.writeFileSync(appFile, origApp);

    // P2-1 & P2-2: nonexistent --workspace fails on hook install; symlink-to-dir hook does not crash hook status
    assert.notEqual(runVibe(['hook', 'install', '--strict', '--workspace', '/tmp/no-such-vibe-ws'], dir).status, 0);
    const dummyDir = path.join(dir, 'tmp-hook-dir');
    fs.mkdirSync(dummyDir);
    const hookFile = path.join(dir, '.git', 'hooks', 'pre-commit');
    fs.symlinkSync(dummyDir, hookFile);
    const symStatus = runVibe(['hook', 'status'], dir);
    assert.equal(symStatus.status, 0, symStatus.stderr);
    assert.match(symStatus.stdout, /unmanaged symlink/);
    fs.unlinkSync(hookFile);

    // P1-3 & P1-4: Subdirectory workspace unrelated monorepo package NOT blocked + sibling repo ../api hook works + ../ blocked from matching "."
    const monoDir = path.join(multiRoot, 'mono');
    fs.mkdirSync(path.join(monoDir, 'packages', 'app', 'src'), { recursive: true });
    fs.mkdirSync(path.join(monoDir, 'packages', 'other'), { recursive: true });
    assert.equal(runGit(['init', '-q'], monoDir).status, 0);
    assert.equal(runGit(['config', 'user.email', 'test@example.com'], monoDir).status, 0);
    assert.equal(runGit(['config', 'user.name', 'Test'], monoDir).status, 0);
    fs.writeFileSync(path.join(monoDir, 'packages', 'app', 'src', 'a.ts'), 'export const a = 1;\n');
    fs.writeFileSync(path.join(monoDir, 'packages', 'other', 'b.ts'), 'export const b = 1;\n');
    assert.equal(runGit(['add', '-A'], monoDir).status, 0);
    assert.equal(runGit(['commit', '-qm', 'init mono'], monoDir).status, 0);
    const monoApp = path.join(monoDir, 'packages', 'app');
    assert.equal(runVibe(['init', '.', '--mode', 'isolated', '--domains', 'app:generic:.'], monoApp).status, 0);
    assert.equal(runVibe(['new', 'mono-spike', '--type', 'spike'], monoApp).status, 0);
    assert.equal(runVibe(['hook', 'install', '--strict'], monoApp).status, 0);
    // Committing unrelated packages/other/b.ts must NOT be falsely blocked by packages/app's spike!
    fs.writeFileSync(path.join(monoDir, 'packages', 'other', 'b.ts'), 'export const b = 2;\n');
    assert.equal(runGit(['add', 'packages/other/b.ts'], monoDir).status, 0);
    const otherCommit = runGit(['commit', '-m', 'unrelated package commit'], monoDir);
    assert.equal(otherCommit.status, 0, `Unrelated monorepo package must not be blocked:\n${otherCommit.stderr}`);

    // Separate sibling repo ../api with workspace in hub/
    const hubDir = path.join(multiRoot, 'hub');
    const apiDir = path.join(multiRoot, 'api');
    fs.mkdirSync(hubDir, { recursive: true });
    fs.mkdirSync(path.join(apiDir, 'src'), { recursive: true });
    fs.mkdirSync(path.join(apiDir, 'core'), { recursive: true });
    assert.equal(runGit(['init', '-q'], apiDir).status, 0);
    assert.equal(runGit(['config', 'user.email', 'test@example.com'], apiDir).status, 0);
    assert.equal(runGit(['config', 'user.name', 'Test'], apiDir).status, 0);
    fs.writeFileSync(path.join(apiDir, 'src', 'index.ts'), 'export const ok = 1;\n');
    fs.writeFileSync(path.join(apiDir, 'core', 'base.ts'), 'export const core = 1;\n');
    assert.equal(runGit(['add', '-A'], apiDir).status, 0);
    assert.equal(runGit(['commit', '-qm', 'init api'], apiDir).status, 0);
    assert.equal(
      runVibe(['init', '.', '--mode', 'root', '--tools', 'none', '--domains', 'api:backend-node:../api'], hubDir).status,
      0
    );
    assert.equal(runVibe(['new', 'sib-feat', '--type', 'feat', '--size', 'S', '--domains', 'api'], hubDir).status, 0);
    const hubChRoot = path.join(hubDir, 'openspec', 'changes');
    const hubChDir = path.join(hubChRoot, fs.readdirSync(hubChRoot).find((n) => n.endsWith('-sib-feat')));
    fs.writeFileSync(
      path.join(hubChDir, 'tasks.md'),
      '# Tasks\n- **Type**: `feat`\n- **Size**: `S`\n- **Domains**: `api`\n## Allowed Scope\n- `../api/src/`\n## Do-Not-Touch\n- `../api/core/`\n'
    );
    assert.equal(
      runVibe(['hook', 'install', '--strict', '--workspace', path.join(hubDir, 'openspec')], apiDir).status,
      0
    );
    // Allowed file in sibling repo passes!
    fs.writeFileSync(path.join(apiDir, 'src', 'index.ts'), 'export const ok = 2;\n');
    assert.equal(runGit(['add', 'src/index.ts'], apiDir).status, 0);
    const sibOk = runGit(['commit', '-m', 'allowed sibling change'], apiDir);
    assert.equal(sibOk.status, 0, `Sibling repo allowed commit must pass:\n${sibOk.stderr}`);
    // Do-Not-Touch file in sibling repo is blocked!
    fs.writeFileSync(path.join(apiDir, 'core', 'base.ts'), 'export const core = 2;\n');
    assert.equal(runGit(['add', 'core/base.ts'], apiDir).status, 0);
    const sibBlock = runGit(['commit', '-m', 'forbidden sibling change'], apiDir);
    assert.notEqual(sibBlock.status, 0, 'Sibling repo Do-Not-Touch must be blocked');
    assert.match(sibBlock.stderr, /Do-Not-Touch/);

    // P1-4: "." Allowed Scope must NOT match "../api/src/index.ts"
    fs.writeFileSync(
      path.join(hubChDir, 'tasks.md'),
      '# Tasks\n- **Type**: `feat`\n- **Size**: `S`\n- **Domains**: `api`\n## Allowed Scope\n- `.`\n## Do-Not-Touch\n- `**/index.ts`\n'
    );
    const p14Res = runVibe(['diff-check', 'sib-feat'], hubDir);
    assert.notEqual(p14Res.status, 0, '"." Allowed Scope must not match "../api/..."');
    assert.match(p14Res.stdout, /Out of Allowed Scope[\s\S]*\.\.\/api\/core\/base\.ts/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
    fs.rmSync(multiRoot, { recursive: true, force: true });
    fs.rmSync(uncreatedDir, { recursive: true, force: true });
  }
});

test('project-scoped skills: isolated copy default + zero git trace (no global ignore), link/copy switch, unlink & P0/P1 safety guards', () => {
  const dir = makeTempGitRepo('vibe-skills-');
  const overlapDir = makeTempGitRepo('vibe-skills-overlap-');
  const falseFlagDir = makeTempGitRepo('vibe-skills-false-');
  const cleanGitEnv = { GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
  try {
    // Mutual exclusion checks
    assert.notEqual(runVibe(['init', '.', '--mode', 'isolated', '--link-skills', '--copy-skills'], dir).status, 0);
    assert.notEqual(runVibe(['init', '.', '--mode', 'isolated', '--no-skills', '--link-skills'], dir).status, 0);
    assert.notEqual(runVibe(['init', '.', '--mode', 'isolated', '--git-exclude', '--no-git-exclude'], dir).status, 0);

    // P0-1 & P2-2: .agents/skills -> KIT_DIR/skills refuses init BEFORE creating .vibe/workspace/
    fs.mkdirSync(path.join(overlapDir, '.agents'), { recursive: true });
    fs.symlinkSync(path.join(KIT_DIR, 'skills'), path.join(overlapDir, '.agents', 'skills'));
    const overlapInit = runVibe(['init', '.', '--mode', 'isolated', '--domains', 'backend:backend-node:server'], overlapDir);
    assert.notEqual(overlapInit.status, 0);
    assert.match(overlapInit.stderr, /overlapping kit source/);
    assert.equal(fs.existsSync(path.join(overlapDir, '.vibe')), false, 'must fail before creating .vibe/');
    assert.equal(fs.existsSync(path.join(KIT_DIR, 'skills', 'workflow-grill', 'SKILL.md')), true);

    // P1-1: --copy-skills=false skips default mounting in isolated mode too
    assert.equal(
      runVibe(['init', '.', '--mode', 'isolated', '--copy-skills=false', '--domains', 'backend:backend-node:server'], falseFlagDir).status,
      0
    );
    assert.throws(() => fs.lstatSync(path.join(falseFlagDir, '.agents', 'skills', 'workflow-grill')));

    // Pre-existing custom project skill inside .agents/skills/ MUST never be touched or hidden
    const customSkillDir = path.join(dir, '.agents', 'skills', 'team-custom-skill');
    fs.mkdirSync(customSkillDir, { recursive: true });
    fs.writeFileSync(path.join(customSkillDir, 'SKILL.md'), '---\nname: team-custom-skill\n---\n# Custom\n');
    assert.equal(runGit(['add', '-A'], dir, cleanGitEnv).status, 0);
    assert.equal(runGit(['commit', '-qm', 'add custom project skill'], dir, cleanGitEnv).status, 0);

    // Isolated init defaults to real directory copy in .agents/skills/workflow-* (universally recognized by all IDE scanners) + .git/info/exclude zero git trace
    const isoInit = runVibe(
      ['init', '.', '--mode', 'isolated', '--domains', 'backend:backend-node:server'],
      dir
    );
    assert.equal(isoInit.status, 0, isoInit.stderr);
    assert.match(isoInit.stdout, /copy -> \.agents\/skills\/ \(9 workflow-\* skills\)/);
    const grillPath = path.join(dir, '.agents', 'skills', 'workflow-grill');
    assert.equal(fs.lstatSync(grillPath).isSymbolicLink(), false, 'isolated init must copy real directories by default');
    assert.equal(fs.existsSync(path.join(dir, '.agents', 'skills', 'workflow-subagent', 'SKILL.md')), true);
    assert.throws(() => fs.lstatSync(path.join(dir, '.agents', 'skills', 'vibe-bootstrap')));

    // ZERO git trace EVEN WITH GIT_CONFIG_GLOBAL=/dev/null
    const statusIso = runGit(['status', '--porcelain'], dir, cleanGitEnv).stdout.trim();
    assert.equal(statusIso, '', `isolated init with copied skills must leave ZERO git trace without global gitignore, got: ${statusIso}`);

    // P2-4: Exact managed skill names in .git/info/exclude do NOT hide user's own workflow-deploy skill
    const customWfDir = path.join(dir, '.agents', 'skills', 'workflow-deploy');
    fs.mkdirSync(customWfDir, { recursive: true });
    fs.writeFileSync(path.join(customWfDir, 'SKILL.md'), '# custom deploy\n');
    const customStatus = runGit(['status', '--porcelain'], dir, cleanGitEnv).stdout.trim();
    assert.match(customStatus, /\.agents\/skills\/workflow-deploy/, 'custom workflow-* project skill must NOT be hidden by exclude');
    fs.rmSync(customWfDir, { recursive: true, force: true });

    // vibe doctor reports 9/9 project skills mounted & vibe skills status reports COPIED
    const doc9 = runVibe(['doctor'], dir);
    assert.equal(doc9.status, 0, doc9.stderr);
    assert.match(doc9.stdout, /Project skills mounted: 9\/9/);
    const stCopy = runVibe(['skills', 'status'], dir);
    assert.equal(stCopy.status, 0);
    assert.match(stCopy.stdout, /\[COPIED\]\s+workflow-subagent/);
    assert.match(stCopy.stdout, /Mounted: 9\/9/);

    // Switch copy -> link requires --force (protects local edits), then link -> copy seamlessly replaces kit symlinks
    assert.match(runVibe(['skills', 'link'], dir).stdout, /\[SKIP\]/);
    assert.equal(fs.lstatSync(grillPath).isSymbolicLink(), false);
    assert.equal(runVibe(['skills', 'link', '--force'], dir).status, 0);
    assert.equal(fs.lstatSync(grillPath).isSymbolicLink(), true);
    assert.equal(runGit(['status', '--porcelain'], dir, cleanGitEnv).stdout.trim(), '', 'symlinked workflow-* must also stay zero git trace');
    assert.equal(runVibe(['skills', 'copy'], dir).status, 0);
    assert.equal(fs.lstatSync(grillPath).isSymbolicLink(), false);

    // P1-2: unlink removes copied Vibe directories without --force while keeping team-custom-skill
    const unlCopied = runVibe(['skills', 'unlink'], dir);
    assert.equal(unlCopied.status, 0, unlCopied.stderr);
    assert.throws(() => fs.lstatSync(grillPath));
    assert.equal(fs.existsSync(path.join(customSkillDir, 'SKILL.md')), true, 'unlink must NEVER remove project custom skills');

    // P1-2 & P1-4: EISDIR safety when SKILL.md is a directory, empty dir not counted as mounted, regular file & stale exported symlink removed on --force
    fs.mkdirSync(path.join(grillPath, 'SKILL.md'), { recursive: true });
    const auditPath = path.join(dir, '.agents', 'skills', 'workflow-audit');
    fs.writeFileSync(auditPath, 'stray file');
    const slicePath = path.join(dir, '.agents', 'skills', 'workflow-slice');
    fs.symlinkSync('/tmp/my-exported-kit-9999/skills/workflow-slice', slicePath);
    const stEdge = runVibe(['skills', 'status'], dir);
    assert.equal(stEdge.status, 0, stEdge.stderr);
    assert.match(stEdge.stdout, /\[INVALID\]\s+workflow-grill/);
    assert.match(stEdge.stdout, /\[FILE\]\s+workflow-audit/);
    assert.match(stEdge.stdout, /\[BROKEN\]\s+workflow-slice/);
    assert.match(stEdge.stdout, /Mounted: 0\/9/);
    const docEdge = runVibe(['doctor'], dir);
    assert.match(docEdge.stdout, /Project skills mounted: 0\/9[\s\S]*--force/);
    assert.equal(runVibe(['skills', 'unlink', '--force'], dir).status, 0);
    assert.throws(() => fs.lstatSync(grillPath));
    assert.throws(() => fs.lstatSync(auditPath));
    assert.throws(() => fs.lstatSync(slicePath));

    // Re-copy and verify doctor returns to 9/9
    assert.equal(runVibe(['skills', 'copy'], dir).status, 0);
    assert.match(runVibe(['doctor'], dir).stdout, /Project skills mounted: 9\/9/);

    // Verify diff-check does NOT exempt custom project skill edits
    assert.equal(runVibe(['new', 'skill-guard', '--type', 'spike', '--domains', 'backend'], dir).status, 0);
    fs.writeFileSync(path.join(customSkillDir, 'SKILL.md'), '# edited custom\n');
    const dcCustom = runVibe(['diff-check', 'skill-guard'], dir);
    assert.notEqual(dcCustom.status, 0, 'custom project skill edits must NOT be exempted by isManagedControlFile');
    assert.match(dcCustom.stdout, /\.agents\/skills\/team-custom-skill\/SKILL\.md/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
    fs.rmSync(overlapDir, { recursive: true, force: true });
    fs.rmSync(falseFlagDir, { recursive: true, force: true });
  }
});

test('vibe update (and upgrade alias): --check, dirty kit guard, ff-only self-update + re-exec project sync, and non-git --project-only', () => {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), 'vibe-update-'));
  const bareRemote = path.join(sandbox, 'remote.git');
  const seedKit = path.join(sandbox, 'seed-kit');
  const localKit = path.join(sandbox, 'local-kit');
  const authorKit = path.join(sandbox, 'author-kit');
  const exportedKit = path.join(sandbox, 'exported-kit');
  const projDir = makeTempGitRepo('vibe-update-proj-');
  const cleanGitEnv = { GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
  const runLocalVibe = (kitRoot, args, cwd) =>
    spawnSync(process.execPath, [path.join(kitRoot, 'bin', 'vibe'), ...args], {
      cwd,
      encoding: 'utf8',
      env: { ...process.env, NO_COLOR: '1' },
    });

  try {
    // 1. Create a local bare remote seeded from vibe export (zero network required)
    assert.equal(runGit(['init', '--bare', '-q', bareRemote], sandbox).status, 0);
    assert.equal(runVibe(['export', seedKit], KIT_DIR).status, 0);
    assert.equal(runGit(['init', '-q', '-b', 'main'], seedKit).status, 0);
    assert.equal(runGit(['config', 'user.email', 'test@example.com'], seedKit).status, 0);
    assert.equal(runGit(['config', 'user.name', 'Test'], seedKit).status, 0);
    assert.equal(runGit(['add', '-A'], seedKit).status, 0);
    assert.equal(runGit(['add', '-f', 'package.json'], seedKit).status, 0);
    assert.equal(runGit(['commit', '-qm', 'initial kit'], seedKit).status, 0);
    assert.equal(runGit(['remote', 'add', 'origin', bareRemote], seedKit).status, 0);
    assert.equal(runGit(['push', '-q', '-u', 'origin', 'main'], seedKit).status, 0);

    // Clone localKit (user's installed kit) and authorKit (upstream author)
    assert.equal(runGit(['clone', '-q', bareRemote, localKit], sandbox).status, 0);
    assert.equal(runGit(['clone', '-q', bareRemote, authorKit], sandbox).status, 0);
    assert.equal(runGit(['config', 'user.email', 'author@example.com'], authorKit).status, 0);
    assert.equal(runGit(['config', 'user.name', 'Author'], authorKit).status, 0);

    // Mutual exclusion check
    assert.notEqual(runLocalVibe(localKit, ['update', '--self-only', '--project-only'], projDir).status, 0);

    // 2. Initialize isolated project from localKit and add custom redlines + custom rules.md note
    assert.equal(
      runLocalVibe(localKit, ['init', '.', '--mode', 'isolated', '--domains', 'backend:backend-node:server'], projDir).status,
      0
    );
    const pilotRouter = path.join(projDir, '.vibe', 'workspace', 'AGENTS.pilot.md');
    fs.writeFileSync(
      pilotRouter,
      fs
        .readFileSync(pilotRouter, 'utf8')
        .replace(
          '<!-- vibe:custom-redlines:start -->\n<!-- vibe:custom-redlines:end -->',
          '<!-- vibe:custom-redlines:start -->\n7. **定制红线**：升级绝不能抹掉我。\n<!-- vibe:custom-redlines:end -->'
        ),
      'utf8'
    );
    const backendRules = path.join(projDir, '.vibe', 'workspace', 'domains', 'backend', 'rules.md');
    fs.appendFileSync(backendRules, '\n- CUSTOM_PROJECT_RULE_SURVIVES\n');

    // 3. Push a simulated upstream v9.9.9 release to bareRemote (including a brand-new skill!)
    const authorPkgPath = path.join(authorKit, 'package.json');
    fs.writeFileSync(
      authorPkgPath,
      fs.readFileSync(authorPkgPath, 'utf8').replace(/"version":\s*"[^"]+"/, '"version": "9.9.9"'),
      'utf8'
    );
    const authorBinPath = path.join(authorKit, 'bin', 'vibe');
    fs.writeFileSync(
      authorBinPath,
      fs.readFileSync(authorBinPath, 'utf8').replace(/const VERSION = '[^']+';/, "const VERSION = '9.9.9';"),
      'utf8'
    );
    fs.appendFileSync(path.join(authorKit, 'domain-packs', 'backend-node', 'patterns.md'), '\n<!-- V999_PATTERN_MARKER -->\n');
    fs.appendFileSync(path.join(authorKit, 'skills', 'workflow-grill', 'SKILL.md'), '\n<!-- V999_SKILL_MARKER -->\n');
    const newSkillDir = path.join(authorKit, 'skills', 'workflow-release');
    fs.mkdirSync(newSkillDir, { recursive: true });
    fs.writeFileSync(
      path.join(newSkillDir, 'SKILL.md'),
      '---\nname: workflow-release\ndescription: New upstream skill\n---\nCheck openspec/config.yaml\n'
    );
    assert.equal(runGit(['add', '-A'], authorKit).status, 0);
    assert.equal(runGit(['add', '-f', 'package.json'], authorKit).status, 0);
    assert.equal(runGit(['commit', '-qm', 'release v9.9.9'], authorKit).status, 0);
    assert.equal(runGit(['push', '-q', 'origin', 'main'], authorKit).status, 0);

    // 4. --check detects update (v9.9.9) + includes Run vibe update CTA without modifying localKit or project!
    const chk = runLocalVibe(localKit, ['update', '--check'], projDir);
    assert.equal(chk.status, 0, chk.stdout + chk.stderr);
    assert.match(chk.stdout, /UPDATE AVAILABLE[\s\S]*v9\.9\.9/);
    assert.match(chk.stdout, /Run vibe update to apply updates/);
    assert.equal(runLocalVibe(localKit, ['--version'], projDir).stdout.trim(), `vibe v${PKG.version}`);

    // 4b. Detached HEAD refused cleanly
    const headSha = runGit(['rev-parse', 'HEAD'], localKit).stdout.trim();
    assert.equal(runGit(['checkout', '-q', '--detach', headSha], localKit).status, 0);
    const detachRes = runLocalVibe(localKit, ['update'], projDir);
    assert.notEqual(detachRes.status, 0);
    assert.match(detachRes.stderr, /detached HEAD/);
    assert.equal(runGit(['checkout', '-q', 'main'], localKit).status, 0);

    // 4c. Diverged branch shows [DIVERGED] in --check and refuses update cleanly
    assert.equal(runGit(['config', 'user.email', 'local@example.com'], localKit).status, 0);
    assert.equal(runGit(['config', 'user.name', 'Local'], localKit).status, 0);
    fs.appendFileSync(path.join(localKit, 'README.md'), '\nlocal diverged commit\n');
    assert.equal(runGit(['add', 'README.md'], localKit).status, 0);
    assert.equal(runGit(['commit', '-qm', 'local diverge'], localKit).status, 0);
    const divChk = runLocalVibe(localKit, ['update', '--check'], projDir);
    assert.equal(divChk.status, 0, divChk.stderr);
    assert.match(divChk.stdout, /\[DIVERGED\]/);
    const divUpd = runLocalVibe(localKit, ['update'], projDir);
    assert.notEqual(divUpd.status, 0);
    assert.match(divUpd.stderr, /diverged/);
    assert.equal(runGit(['reset', '--hard', 'HEAD~1'], localKit).status, 0);

    // 4d. Pruned upstream branch does NOT crash with uncaught exception
    assert.equal(runGit(['checkout', '-q', '-b', 'temp-pruned'], authorKit).status, 0);
    assert.equal(runGit(['push', '-q', '-u', 'origin', 'temp-pruned'], authorKit).status, 0);
    assert.equal(runGit(['fetch', '-q', 'origin'], localKit).status, 0);
    assert.equal(runGit(['checkout', '-q', '-b', 'temp-pruned', 'origin/temp-pruned'], localKit).status, 0);
    assert.equal(runGit(['push', '-q', 'origin', '--delete', 'temp-pruned'], authorKit).status, 0);
    const prunedChk = runLocalVibe(localKit, ['update', '--check', '--self-only'], projDir);
    assert.equal(prunedChk.status, 0, `pruned upstream should fall back cleanly to origin/main:\n${prunedChk.stderr}`);
    assert.equal(runGit(['checkout', '-q', 'main'], localKit).status, 0);
    assert.equal(runGit(['branch', '-D', 'temp-pruned'], localKit).status, 0);

    // 5. Dirty localKit refuses update safely (never discards local kit edits)
    fs.appendFileSync(path.join(localKit, 'README.md'), '\nlocal dirty edit\n');
    const dirtyUpd = runLocalVibe(localKit, ['update'], projDir);
    assert.notEqual(dirtyUpd.status, 0);
    assert.match(dirtyUpd.stderr, /uncommitted changes/);
    assert.equal(runGit(['checkout', '--', 'README.md'], localKit).status, 0);

    // 6. Full `vibe upgrade` pulls v9.9.9, re-execs the NEW v9.9.9 CLI, and syncs project packs + router + copied skills (including new workflow-release)!
    const upd = runLocalVibe(localKit, ['upgrade'], projDir);
    assert.equal(upd.status, 0, upd.stdout + upd.stderr);
    assert.match(upd.stdout, /\[UPDATED\] vibe CLI:.*-> v9\.9\.9/);
    assert.match(upd.stdout, /AGENTS\.pilot\.md.*-> v9\.9\.9, custom redlines preserved/);
    assert.equal(runLocalVibe(localKit, ['--version'], projDir).stdout.trim(), 'vibe v9.9.9');
    assert.match(fs.readFileSync(pilotRouter, 'utf8'), /升级绝不能抹掉我/);
    assert.match(fs.readFileSync(backendRules, 'utf8'), /CUSTOM_PROJECT_RULE_SURVIVES/);
    assert.match(
      fs.readFileSync(path.join(projDir, '.vibe', 'workspace', 'domains', 'backend', 'patterns.md'), 'utf8'),
      /V999_PATTERN_MARKER/
    );
    assert.match(
      fs.readFileSync(path.join(projDir, '.agents', 'skills', 'workflow-grill', 'SKILL.md'), 'utf8'),
      /V999_SKILL_MARKER/
    );
    assert.equal(fs.existsSync(path.join(projDir, '.agents', 'skills', 'workflow-release', 'SKILL.md')), true);
    // Zero git trace preserved in isolated project after update (even with brand-new upstream skill)!
    assert.equal(runGit(['status', '--porcelain'], projDir, cleanGitEnv).stdout.trim(), '');

    // 6b. Non-Vibe directory at .agents/skills/workflow-grill is NOT overwritten without --force, and SKILL.md-as-directory recovers cleanly on --force
    const grillSkillDir = path.join(projDir, '.agents', 'skills', 'workflow-grill');
    fs.rmSync(grillSkillDir, { recursive: true, force: true });
    fs.mkdirSync(grillSkillDir, { recursive: true });
    fs.writeFileSync(path.join(grillSkillDir, 'SKILL.md'), '# My custom non-vibe skill\n');
    const keepCustomUpd = runLocalVibe(localKit, ['update', '--project-only'], projDir);
    assert.equal(keepCustomUpd.status, 0, keepCustomUpd.stderr);
    assert.match(keepCustomUpd.stdout, /\[SKIP\][\s\S]*workflow-grill/);
    assert.equal(fs.readFileSync(path.join(grillSkillDir, 'SKILL.md'), 'utf8'), '# My custom non-vibe skill\n');
    // EISDIR recovery: replace SKILL.md with a directory, verify update --project-only --force succeeds without crashing
    fs.unlinkSync(path.join(grillSkillDir, 'SKILL.md'));
    fs.mkdirSync(path.join(grillSkillDir, 'SKILL.md'), { recursive: true });
    const recoverUpd = runLocalVibe(localKit, ['update', '--project-only', '--force'], projDir);
    assert.equal(recoverUpd.status, 0, recoverUpd.stderr);
    assert.match(fs.readFileSync(path.join(grillSkillDir, 'SKILL.md'), 'utf8'), /V999_SKILL_MARKER/);

    // 6c. Malformed custom-redlines refuses update with `vibe update --force` hint BEFORE mutating packs/skills
    const savedPilot = fs.readFileSync(pilotRouter, 'utf8');
    fs.writeFileSync(pilotRouter, '# hand-edited router without markers\n');
    const badMarkChk = runLocalVibe(localKit, ['update', '--check', '--project-only'], projDir);
    assert.match(badMarkChk.stdout, /missing or malformed custom-redlines markers/);
    const badMarkUpd = runLocalVibe(localKit, ['update', '--project-only'], projDir);
    assert.notEqual(badMarkUpd.status, 0);
    assert.match(badMarkUpd.stderr, /vibe update --force/);
    fs.writeFileSync(pilotRouter, savedPilot, 'utf8');

    // 6d. Overlap guard in Stage 2: .agents/skills -> localKit/skills reports [ERR] on --check & fails BEFORE mutating packs
    fs.rmSync(path.join(projDir, '.agents', 'skills'), { recursive: true, force: true });
    fs.symlinkSync(path.join(localKit, 'skills'), path.join(projDir, '.agents', 'skills'));
    const ovChk = runLocalVibe(localKit, ['update', '--check', '--project-only'], projDir);
    assert.match(ovChk.stdout, /\[ERR\][\s\S]*overlapping kit source/);
    const ovUpd = runLocalVibe(localKit, ['update', '--project-only'], projDir);
    assert.notEqual(ovUpd.status, 0);
    assert.match(ovUpd.stderr, /overlapping kit source/);

    // 7. Non-git exported kit skips Stage 1 gracefully and runs Stage 2 cleanly
    assert.equal(runVibe(['export', exportedKit], KIT_DIR).status, 0);
    const nonGitUpd = runLocalVibe(exportedKit, ['update', '--check'], projDir);
    assert.equal(nonGitUpd.status, 0, nonGitUpd.stdout + nonGitUpd.stderr);
    assert.match(nonGitUpd.stdout, /non-git directory/);
  } finally {
    fs.rmSync(sandbox, { recursive: true, force: true });
    fs.rmSync(projDir, { recursive: true, force: true });
  }
});

test('machine-readable --json outputs (init --dry-run, doctor, status, diff-check, update --check) & Electron hook guard', () => {
  const dir = makeTempGitRepo('vibe-json-');
  try {
    fs.writeFileSync(path.join(dir, 'server', 'package.json'), JSON.stringify({ name: 'srv', dependencies: { fastify: '^4.0.0' } }));
    fs.writeFileSync(path.join(dir, 'admin', 'package.json'), JSON.stringify({ name: 'adm', dependencies: { vue: '^3.4.0' } }));
    assert.equal(runGit(['add', '-f', 'server/package.json', 'admin/package.json'], dir).status, 0);
    assert.equal(runGit(['commit', '-qm', 'add manifests'], dir).status, 0);
    // 1. init --auto --dry-run --json before initialization (read-only, creates no files)
    const dryBefore = runVibe(['init', '.', '--auto', '--dry-run', '--json'], dir);
    assert.equal(dryBefore.status, 0, dryBefore.stderr);
    const dryBeforeJson = JSON.parse(dryBefore.stdout);
    assert.equal(dryBeforeJson.ok, true);
    assert.equal(dryBeforeJson.existingWorkspace, false);
    assert.equal(dryBeforeJson.inherited, false);
    assert.ok(dryBeforeJson.detectedDomains.length >= 2);
    assert.equal(fs.existsSync(path.join(dir, '.vibe')), false);
    assert.equal(fs.existsSync(path.join(dir, 'openspec')), false);

    // 2. Initialize isolated workspace
    assert.equal(runVibe(['init', '.', '--auto', '--mode', 'isolated'], dir).status, 0);

    // 2b. init --dry-run --json inside a nested child directory reports inherited parent workspace
    const childDir = path.join(dir, 'admin');
    const dryChild = runVibe(['init', '.', '--auto', '--dry-run', '--json'], childDir);
    assert.equal(dryChild.status, 0, dryChild.stderr);
    const dryChildJson = JSON.parse(dryChild.stdout);
    assert.equal(dryChildJson.existingWorkspace, true);
    assert.equal(dryChildJson.inherited, true);
    assert.equal(dryChildJson.workspaceRoot, fs.realpathSync(dir));

    // 3. doctor --json
    const doc = runVibe(['doctor', '--json'], dir);
    assert.equal(doc.status, 0, doc.stderr);
    const docJson = JSON.parse(doc.stdout);
    assert.equal(docJson.ok, true);
    assert.equal(docJson.mode, 'isolated');
    assert.equal(docJson.skills.mounted, docJson.skills.total);
    assert.ok(Array.isArray(docJson.domains) && docJson.domains.length >= 2);
    assert.equal(docJson.errors.length, 0);

    // 4. status --json (empty -> then with active fix change)
    const stEmpty = runVibe(['status', '--json'], dir);
    assert.equal(stEmpty.status, 0, stEmpty.stderr);
    assert.deepEqual(JSON.parse(stEmpty.stdout).changes, []);

    const mk = runVibe(['new', 'pay-npe', '--type', 'fix', '--domains', 'backend'], dir);
    assert.equal(mk.status, 0, mk.stderr);
    const stOne = runVibe(['status', '--json'], dir);
    assert.equal(stOne.status, 0, stOne.stderr);
    const stOneJson = JSON.parse(stOne.stdout);
    assert.equal(stOneJson.changes.length, 1);
    const ch = stOneJson.changes[0];
    assert.equal(ch.type, 'fix');
    assert.equal(ch.breakerCount, 0);
    assert.equal(ch.artifacts.rca.exists, true);
    assert.equal(ch.readyToArchive, false);

    // 5. diff-check --json (pass & out-of-scope fail still emits valid JSON)
    const dcOk = runVibe(['diff-check', ch.id, '--json'], dir);
    assert.equal(dcOk.status, 0, dcOk.stderr);
    const dcOkJson = JSON.parse(dcOk.stdout);
    assert.equal(dcOkJson.ok, true);
    assert.equal(dcOkJson.summary.errors, 0);

    fs.writeFileSync(path.join(dir, 'admin', 'src', 'main.ts'), 'export const ui = false;\n');
    const dcFail = runVibe(['diff-check', ch.id, '--json'], dir);
    assert.equal(dcFail.status, 1);
    const dcFailJson = JSON.parse(dcFail.stdout);
    assert.equal(dcFailJson.ok, false);
    assert.ok(dcFailJson.outOfScope.includes('admin/src/main.ts'));
    assert.equal(dcFailJson.errors[0].code, 'OUT_OF_SCOPE');

    // 6. update --check --json --project-only
    const updChk = runVibe(['update', '--check', '--project-only', '--json'], dir);
    assert.equal(updChk.status, 0, updChk.stderr);
    const updJson = JSON.parse(updChk.stdout);
    assert.equal(updJson.ok, true);
    assert.equal(updJson.project.detected, true);
    assert.equal(updJson.project.mode, 'isolated');
    assert.equal(updJson.project.updateAvailable, false);

    // 7. Electron hook guard: when invoked under simulated Electron with no standalone node in PATH,
    // pre-commit hook must prefix ELECTRON_RUN_AS_NODE=1
    const hookRes = spawnSync(process.execPath, [VIBE_BIN, 'hook', 'install'], {
      cwd: dir,
      encoding: 'utf8',
      env: { PATH: '/usr/bin:/bin', VIBE_FORCE_ELECTRON_HOOK: '1' },
    });
    assert.equal(hookRes.status, 0, hookRes.stderr);
    const hookBody = fs.readFileSync(path.join(dir, '.git', 'hooks', 'pre-commit'), 'utf8');
    assert.match(hookBody, /ELECTRON_RUN_AS_NODE=1 /);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
