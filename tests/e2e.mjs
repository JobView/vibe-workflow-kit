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
    /\b(aicall|aicallpro|gankao|spring-boot-server|admin_vue|app_ai_outbound_call|gke501001|BaseAdminController|AppResResult|ThreadLocalUtil|ego-browser)\b|\/(Users|home)\/[A-Za-z0-9._-]+\//i;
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
  assert.match(packsOut.stdout, /Riverpod \+ Freezed/);

  const capsOut = runVibe(['caps', '--category', 'server'], KIT_DIR);
  assert.equal(capsOut.status, 0);
  assert.match(capsOut.stdout, /server\/database/);
  assert.match(capsOut.stdout, /server\/redis/);
  assert.doesNotMatch(capsOut.stdout, /mobile\/ui-nav/);
});

test('single-repo --auto, boolean flag order, --mode validation, no static skill copy, and "." diff-check (A-01, B-02, B-05, B-07)', () => {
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
    // Root mode does NOT silently snapshot static skills unless --copy-skills is passed
    assert.equal(fs.existsSync(path.join(dir, '.agents', 'skills')), false);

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

test('install.sh: sandboxed HOME install & uninstall with symlinked skills dir (B-09)', () => {
  const fakeHome = fs.mkdtempSync(path.join(os.tmpdir(), 'vibe-home-'));
  try {
    // Symlinked ~/.agents/skills (common with dotfiles/Stow/Nix) — previously crashed Bash 3.2 set -u
    const realSkills = path.join(fakeHome, 'dotfiles-skills');
    fs.mkdirSync(realSkills, { recursive: true });
    fs.mkdirSync(path.join(fakeHome, '.agents'), { recursive: true });
    fs.symlinkSync(realSkills, path.join(fakeHome, '.agents', 'skills'));

    const inst = spawnSync('bash', [path.join(KIT_DIR, 'install.sh')], {
      cwd: KIT_DIR,
      encoding: 'utf8',
      env: { ...process.env, HOME: fakeHome },
    });
    assert.equal(inst.status, 0, inst.stdout + inst.stderr);
    assert.equal(fs.lstatSync(path.join(fakeHome, '.local', 'bin', 'vibe')).isSymbolicLink(), true);
    assert.equal(fs.lstatSync(path.join(realSkills, 'workflow-scenario')).isSymbolicLink(), true);

    const uninst = spawnSync('bash', [path.join(KIT_DIR, 'install.sh'), '--uninstall'], {
      cwd: KIT_DIR,
      encoding: 'utf8',
      env: { ...process.env, HOME: fakeHome },
    });
    assert.equal(uninst.status, 0, uninst.stdout + uninst.stderr);
    assert.equal(fs.existsSync(path.join(fakeHome, '.local', 'bin', 'vibe')), false);
    assert.equal(fs.existsSync(path.join(realSkills, 'workflow-scenario')), false);

    // R2-17: Broken symlinked ~/.agents/skills must warn and not crash mkdir -p
    fs.rmSync(realSkills, { recursive: true, force: true });
    const brokenInst = spawnSync('bash', [path.join(KIT_DIR, 'install.sh')], {
      cwd: KIT_DIR,
      encoding: 'utf8',
      env: { ...process.env, HOME: fakeHome },
    });
    assert.equal(brokenInst.status, 0, brokenInst.stdout + brokenInst.stderr);
    assert.match(brokenInst.stderr, /Skipping broken symlink/);
  } finally {
    fs.rmSync(fakeHome, { recursive: true, force: true });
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
