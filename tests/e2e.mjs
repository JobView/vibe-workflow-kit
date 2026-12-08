import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const KIT_DIR = path.resolve(path.dirname(__filename), '..');
const VIBE_BIN = path.join(KIT_DIR, 'bin', 'vibe');
const PKG = JSON.parse(fs.readFileSync(path.join(KIT_DIR, 'package.json'), 'utf8'));

function runVibe(args, cwd) {
  return spawnSync(process.execPath, [VIBE_BIN, ...args], {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, NO_COLOR: '1' },
  });
}

function runGit(args, cwd) {
  return spawnSync('git', args, {
    cwd,
    encoding: 'utf8',
  });
}

function makeTempGitRepo(prefix = 'vibe-test-') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  assert.equal(runGit(['init', '-q'], dir).status, 0);
  assert.equal(runGit(['config', 'user.email', 'test@example.com'], dir).status, 0);
  assert.equal(runGit(['config', 'user.name', 'Test'], dir).status, 0);
  fs.mkdirSync(path.join(dir, 'server', 'src'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'admin', 'src'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'flutter-app'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'server', 'src', 'app.ts'), 'export const ok = true;\n');
  fs.writeFileSync(path.join(dir, 'server', 'src', 'core.ts'), 'export const core = 1;\n');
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

test('kit integrity: version sync, line budgets, zero coupling, packs & caps', () => {
  const ver = runVibe(['--version'], KIT_DIR);
  assert.equal(ver.status, 0);
  assert.equal(ver.stdout.trim(), `vibe v${PKG.version}`);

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

  // Zero company-specific coupling across tracked kit text files
  const forbidden = /\b(aicallpro|gankao|spring-boot-server|admin_vue|app_ai_outbound_call|gke501001)\b/i;
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.name === '.git' || e.name === 'node_modules') continue;
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full);
      else if (full !== __filename) {
        const content = fs.readFileSync(full, 'utf8');
        assert.ok(!forbidden.test(content), `Company-specific coupling found in ${full}`);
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

test('isolated init stays zero-trace in git and sync-packs --router preserves custom redlines', () => {
  const dir = makeTempGitRepo('vibe-iso-');
  try {
    const initRes = runVibe(
      ['init', '.', '--mode', 'isolated', '--domains', 'backend:backend-node:server,admin:web-vue:admin'],
      dir
    );
    assert.equal(initRes.status, 0, initRes.stderr);

    const status = runGit(['status', '--porcelain'], dir);
    assert.equal(status.stdout.trim(), '', 'isolated init must leave zero git status trace');

    const doc1 = runVibe(['doctor'], dir);
    assert.equal(doc1.status, 0, doc1.stdout + doc1.stderr);
    assert.match(doc1.stdout, /Summary: 0 error\(s\), 0 warning\(s\)\./);

    // Simulate an outdated router with custom redlines
    const pilotPath = path.join(dir, '.vibe', 'workspace', 'AGENTS.pilot.md');
    let text = fs.readFileSync(pilotPath, 'utf8');
    text = text.replace(/<!-- vibe-router-version: [^>]+ -->/, '<!-- vibe-router-version: 1.0.0 -->');
    text = text.replace(
      '<!-- vibe:custom-redlines:start -->\n<!-- vibe:custom-redlines:end -->',
      '<!-- vibe:custom-redlines:start -->\n7. **项目定制红线**：严禁修改 legacy_billing 历史表。\n<!-- vibe:custom-redlines:end -->'
    );
    fs.writeFileSync(pilotPath, text, 'utf8');

    const docOld = runVibe(['doctor'], dir);
    assert.equal(docOld.status, 0);
    assert.match(docOld.stdout, /Root router template is outdated/);

    const syncRes = runVibe(['sync-packs', '--router'], dir);
    assert.equal(syncRes.status, 0, syncRes.stderr);
    assert.match(syncRes.stdout, /custom redlines preserved/);

    const refreshed = fs.readFileSync(pilotPath, 'utf8');
    assert.match(refreshed, new RegExp(`vibe-router-version: ${PKG.version.replace(/\./g, '\\.')}`));
    assert.match(refreshed, /严禁修改 legacy_billing 历史表/);

    const docClean = runVibe(['doctor'], dir);
    assert.equal(docClean.status, 0);
    assert.match(docClean.stdout, /Summary: 0 error\(s\), 0 warning\(s\)\./);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('all 6 --type scenarios: new, status, context, diff-check guardrails, and archive gates', () => {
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
          'backend:backend-node:server,admin:web-vue:admin,mobile:mobile-flutter:flutter-app',
        ],
        dir
      ).status,
      0
    );
    assert.equal(runGit(['add', '-A'], dir).status, 0);
    assert.equal(runGit(['commit', '-qm', 'init vibe'], dir).status, 0);

    for (const args of [
      ['new', 'feat-one', '--type', 'feat', '--size', 'M', '--domains', 'backend,admin'],
      ['new', 'bug-one', '--type', 'fix', '--domains', 'backend'],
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
    assert.match(st.stdout, /\[feat\/M\]/);
    assert.match(st.stdout, /\[fix\/S\]/);
    assert.match(st.stdout, /\[perf\/M\]/);
    assert.match(st.stdout, /\[refactor\/M\]/);
    assert.match(st.stdout, /\[hotfix\/S\]/);
    assert.match(st.stdout, /24h-debt: 0\/3/);
    assert.match(st.stdout, /\[spike\/S\]/);

    // Context manifest includes scenario docs, capability category shorthand & deep refs
    const ctxPerf = runVibe(['context', 'perf-one', '--cap', 'server', '--patterns', '--refs'], dir);
    assert.equal(ctxPerf.status, 0);
    assert.match(ctxPerf.stdout, /benchmark\.md/);
    assert.match(ctxPerf.stdout, /server\/database/);
    assert.match(ctxPerf.stdout, /patterns\.md/);
    assert.match(ctxPerf.stdout, /01-error-and-schema-boundaries\.md/);

    // Guardrail 1: spike diff-check blocks any business file modification
    fs.appendFileSync(path.join(dir, 'server', 'src', 'app.ts'), 'export const x = 1;\n');
    const dcSpike = runVibe(['diff-check', 'spk-one'], dir);
    assert.notEqual(dcSpike.status, 0);
    assert.match(dcSpike.stdout, /Spike Explore-Only Violation/);

    // Guardrail 2: hotfix diff-check passes without tasks.md when edit is within domain
    const dcHot = runVibe(['diff-check', 'hot-one'], dir);
    assert.equal(dcHot.status, 0, dcHot.stdout + dcHot.stderr);

    // Guardrail 3: Do-Not-Touch + secret leak + linter tamper detection on fix
    const fixDir = path.join(
      dir,
      'openspec',
      'changes',
      fs.readdirSync(path.join(dir, 'openspec', 'changes')).find((n) => n.endsWith('-bug-one'))
    );
    const fixTasks = path.join(fixDir, 'tasks.md');
    fs.writeFileSync(
      fixTasks,
      fs.readFileSync(fixTasks, 'utf8').replace(/## Do-Not-Touch[\s\S]*?## Review Focus/, '## Do-Not-Touch\n\n- `server/src/core.ts`\n\n## Review Focus'),
      'utf8'
    );
    const fakeKey = 'sk-' + 'AbCdEf1234567890GhIjKlMnOpQrStUv';
    fs.appendFileSync(path.join(dir, 'server', 'src', 'core.ts'), `export const k = "${fakeKey}";\n`);
    fs.appendFileSync(path.join(dir, 'flutter-app', 'analysis_options.yaml'), '# tamper\n');
    const dcFix = runVibe(['diff-check', 'bug-one'], dir);
    assert.notEqual(dcFix.status, 0);
    assert.match(dcFix.stdout, /Potential Secret Leaks Detected/);
    assert.match(dcFix.stdout, /Do-Not-Touch Violations/);
    assert.match(dcFix.stdout, /Linter \/ Compiler Guardrail Config Modified/);

    // Restore workspace clean
    assert.equal(runGit(['checkout', '--', '.'], dir).status, 0);

    // Archive gate: spike -> auto ADR without verify.md
    assert.notEqual(runVibe(['archive', 'spk-one'], dir).status, 0);
    const spkDir = path.join(
      dir,
      'openspec',
      'changes',
      fs.readdirSync(path.join(dir, 'openspec', 'changes')).find((n) => n.endsWith('-spk-one'))
    );
    fillTodos(path.join(spkDir, 'spike.md'));
    const archSpk = runVibe(['archive', 'spk-one'], dir);
    assert.equal(archSpk.status, 0, archSpk.stderr);
    const adrs = fs.readdirSync(path.join(dir, 'openspec', 'adr')).filter((f) => f.endsWith('-spk-one.md'));
    assert.equal(adrs.length, 1);

    // Archive gate: hotfix blocks on incomplete 24h debt, passes after all 3 checked
    const hotDir = path.join(
      dir,
      'openspec',
      'changes',
      fs.readdirSync(path.join(dir, 'openspec', 'changes')).find((n) => n.endsWith('-hot-one'))
    );
    fillTodos(path.join(hotDir, 'verify.md'));
    fillTodos(path.join(hotDir, 'incident.md'));
    const archHotFail = runVibe(['archive', 'hot-one'], dir);
    assert.notEqual(archHotFail.status, 0);
    assert.match(archHotFail.stderr, /hotfix 24h debt incomplete/);
    checkAllBoxes(path.join(hotDir, 'incident.md'));
    assert.equal(runVibe(['archive', 'hot-one'], dir).status, 0);

    // Archive gate: perf blocks when benchmark.md has TODOs, passes after filled
    const perfDir = path.join(
      dir,
      'openspec',
      'changes',
      fs.readdirSync(path.join(dir, 'openspec', 'changes')).find((n) => n.endsWith('-perf-one'))
    );
    checkAllBoxes(path.join(perfDir, 'tasks.md'));
    fillTodos(path.join(perfDir, 'verify.md'));
    const archPerfFail = runVibe(['archive', 'perf-one'], dir);
    assert.notEqual(archPerfFail.status, 0);
    assert.match(archPerfFail.stderr, /benchmark\.md still contains/);
    fillTodos(path.join(perfDir, 'benchmark.md'));
    assert.equal(runVibe(['archive', 'perf-one'], dir).status, 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('vibe hook: zero-trace pre-commit blocks secrets, strict blocks spike, safe uninstall', () => {
  const dir = makeTempGitRepo('vibe-hook-');
  try {
    assert.equal(
      runVibe(['init', '.', '--mode', 'isolated', '--domains', 'backend:backend-node:server'], dir).status,
      0
    );

    const inst = runVibe(['hook', 'install'], dir);
    assert.equal(inst.status, 0, inst.stderr);
    assert.equal(runGit(['status', '--porcelain'], dir).stdout.trim(), '', 'hook install must be zero-trace');

    const statusOut = runVibe(['hook', 'status'], dir);
    assert.equal(statusOut.status, 0);
    assert.match(statusOut.stdout, /installed \(default\)/);

    // Real git commit with secret MUST be blocked by pre-commit hook
    const fakeSecret = 'ghp_' + '1234567890abcdefghijklmnop';
    fs.writeFileSync(path.join(dir, 'server', 'src', 'app.ts'), `export const token = "${fakeSecret}";\n`);
    assert.equal(runGit(['add', 'server/src/app.ts'], dir).status, 0);
    const badCommit = runGit(['commit', '-m', 'leak secret'], dir);
    assert.notEqual(badCommit.status, 0, 'pre-commit hook must block staged secret');
    assert.match(badCommit.stderr, /Potential secret leak/);

    // Clean commit succeeds
    fs.writeFileSync(path.join(dir, 'server', 'src', 'app.ts'), 'export const clean = true;\n');
    assert.equal(runGit(['add', 'server/src/app.ts'], dir).status, 0);
    const goodCommit = runGit(['commit', '-m', 'clean change'], dir);
    assert.equal(goodCommit.status, 0, goodCommit.stderr);

    // Strict mode blocks committing business code during active spike
    assert.equal(runVibe(['hook', 'install', '--strict'], dir).status, 0);
    assert.equal(runVibe(['new', 'explore-x', '--type', 'spike', '--domains', 'backend'], dir).status, 0);
    fs.writeFileSync(path.join(dir, 'server', 'src', 'app.ts'), 'export const poc = true;\n');
    assert.equal(runGit(['add', 'server/src/app.ts'], dir).status, 0);
    const strictSpikeCommit = runGit(['commit', '-m', 'poc in prod'], dir);
    assert.notEqual(strictSpikeCommit.status, 0, 'strict hook must block business commit during active spike');
    assert.match(strictSpikeCommit.stderr, /spike explore-only violation/);

    // Uninstall removes managed hook cleanly
    assert.equal(runVibe(['hook', 'uninstall'], dir).status, 0);
    const hookFile = path.join(dir, '.git', 'hooks', 'pre-commit');
    assert.equal(fs.existsSync(hookFile), false);

    // Refuses to delete or overwrite unmanaged custom hook without --force
    fs.writeFileSync(hookFile, '#!/bin/sh\necho custom\n', { mode: 0o755 });
    assert.notEqual(runVibe(['hook', 'install'], dir).status, 0);
    assert.notEqual(runVibe(['hook', 'uninstall'], dir).status, 0);
    assert.equal(fs.existsSync(hookFile), true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
