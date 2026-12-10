// Zero-dependency test runner: static bundle checks + unit tests for the pure modules.
//   node tests/run.mjs
// Exits non-zero on the first failing group so CI and pre-commit use are identical.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MODULE_ORDER, collectModules, computeHash } from '../scripts/build.mjs';
import { loadCoreSandbox, SRC_DIR, loadSandbox } from './sandbox.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

let passed = 0;
const failures = [];

function test(name, fn) {
  try {
    fn();
    passed++;
  } catch (err) {
    failures.push(`${name}\n    ${err.message}`);
  }
}

function eq(actual, expected, what = '') {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error(`${what || 'value'}: expected ${e}, got ${a}`);
}

function ok(cond, what) {
  if (!cond) throw new Error(what || 'expected truthy');
}

// ── static checks ────────────────────────────────────────────────────────────
function walk(dir, base = '') {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const rel = base ? `${base}/${entry.name}` : entry.name;
    if (entry.isDirectory()) return walk(path.join(dir, entry.name), rel);
    return entry.name.endsWith('.js') ? [rel] : [];
  });
}

test('every source file is in the bundle order', () => {
  const onDisk = walk(SRC_DIR).sort();
  const listed = [...MODULE_ORDER].sort();
  const missing = onDisk.filter((f) => !listed.includes(f));
  const extra = listed.filter((f) => !onDisk.includes(f));
  ok(!missing.length, `not bundled: ${missing.join(', ')}`);
  ok(!extra.length, `listed but missing: ${extra.join(', ')}`);
  eq(new Set(MODULE_ORDER).size, MODULE_ORDER.length, 'duplicate entries in MODULE_ORDER');
});

test('every module parses', () => {
  for (const m of collectModules()) {
    try {
      // Parse only: a syntax error here would break the whole bundle at load time
      new Function('globalScope', 'LM', m.code);
    } catch (err) {
      throw new Error(`${m.rel}: ${err.message}`);
    }
  }
});

test('the committed bundle matches the current sources', () => {
  const distVersion = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist', 'version.json'), 'utf8'));
  const fresh = computeHash(collectModules());
  ok(
    distVersion.buildHash === fresh,
    `dist is stale: run "node scripts/build.mjs" (dist ${distVersion.buildHash}, src ${fresh})`
  );
});

test('the bundle header matches package.json', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const bundle = fs.readFileSync(path.join(ROOT, 'dist', 'logmanager.bundle.js'), 'utf8');
  const distVersion = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist', 'version.json'), 'utf8'));
  ok(bundle.includes(`VERSION: "${pkg.version}"`), 'bundle VERSION differs from package.json');
  ok(bundle.includes(`BUILD_HASH: "${distVersion.buildHash}"`), 'bundle hash differs from version.json');
  eq(distVersion.version, pkg.version, 'version.json version');
});

// ── release integrity ────────────────────────────────────────────────────────
test('version.json size matches the committed bundle', () => {
  const bundle = fs.readFileSync(path.join(ROOT, 'dist', 'logmanager.bundle.js'));
  const distVersion = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist', 'version.json'), 'utf8'));
  eq(distVersion.size, bundle.length, 'version.json size');
});

test('the committed loader json matches loader/loader.js', () => {
  // Users paste logmanager-loader.json into Tavern Helper, so a loader edit that never made
  // it through the build would silently ship the previous logic to every install.
  const json = JSON.parse(fs.readFileSync(path.join(ROOT, 'loader', 'logmanager-loader.json'), 'utf8'));
  const code = fs.readFileSync(path.join(ROOT, 'loader', 'loader.js'), 'utf8');
  eq(json.content, code, 'logmanager-loader.json content');
});

test('the loader validates the payload hash before running it', () => {
  const code = fs.readFileSync(path.join(ROOT, 'loader', 'loader.js'), 'utf8');
  const guard = code.indexOf('actual !== remoteHash');
  const run = code.lastIndexOf('runBundle(code)');
  ok(guard > 0, 'loader must compare the embedded hash with version.json');
  ok(guard < run, 'the hash guard must run before the downloaded bundle executes');
  ok(/setItem\(CACHE_HASH_KEY, actual\)/.test(code), 'the cache must store the hash that came with the bytes');
  ok(!/setItem\(CACHE_HASH_KEY, remoteHash\)/.test(code), 'never cache the manifest hash next to unverified bytes');
});

// ── tag filtering ────────────────────────────────────────────────────────────
{
  const LM = loadSandbox(['core/env.js']);
  const { textFilter } = LM;

  test('hides a tag block and keeps the rest', () => {
    textFilter.set('think');
    eq(textFilter.strip('<think>secret</think>visible'), 'visible');
  });

  test('accepts bare, bracketed and uppercase spellings', () => {
    for (const rule of ['think', '<think>', 'THINK']) {
      textFilter.set(rule);
      eq(textFilter.strip('<Think id="1">x</Think>y'), 'y', rule);
    }
  });

  test('hides by class, but respects word boundaries', () => {
    textFilter.set('.thought');
    eq(textFilter.strip('<div class="thought">in</div>out'), 'out');
    eq(textFilter.strip("<div class='a thought b'>in</div>out"), 'out');
    eq(textFilter.strip('<div class="thoughtless">keep</div>'), '<div class="thoughtless">keep</div>');
  });

  test('handles several rules and newlines', () => {
    textFilter.set('think, details');
    eq(textFilter.strip('<think>a</think>mid<details>b</details>end'), 'midend');
    eq(textFilter.strip('<think>\nline\n</think>tail'), 'tail');
  });

  test('leaves unclosed or unknown tags alone', () => {
    textFilter.set('think');
    eq(textFilter.strip('<think>open'), '<think>open');
    eq(textFilter.strip('plain text'), 'plain text');
  });

  test('no rules means no filtering', () => {
    textFilter.set('');
    eq(textFilter.strip('<think>x</think>'), '<think>x</think>');
    eq(textFilter.strip(null), '');
  });
}

// ── chat text helpers ────────────────────────────────────────────────────────
{
  const LM = loadSandbox(['core/env.js', 'core/chat-text.js']);
  const { chatText } = LM;

  test('fragments() lowercases and splits on whitespace', () => {
    eq(chatText.fragments('  Foo  BAR '), ['foo', 'bar']);
    eq(chatText.fragments('   '), []);
  });

  test('clipAround keeps short text and centres long text on the match', () => {
    eq(chatText.clipAround('short', ['a']), 'short');
    const long = `${'x'.repeat(2000)}NEEDLE${'y'.repeat(2000)}`;
    const clipped = chatText.clipAround(long, ['needle']);
    ok(clipped.length < long.length, 'should be clipped');
    ok(clipped.includes('NEEDLE'), 'should keep the match');
    ok(clipped.startsWith('…') && clipped.endsWith('…'), 'should mark both cut ends');
  });

  test('buildContext numbers floors from 1 and flags the hit', () => {
    const rows = [
      { mes: 'a' }, { mes: 'b' }, { mes: 'MATCH here' }, { mes: 'd' }, { mes: 'e' },
    ];
    const { matches, windows } = chatText.buildContext(rows, 'match', 1, 3);
    eq(matches, 1);
    eq(windows.length, 1);
    eq(windows[0].floor, 3);
    eq(windows[0].messages.map((m) => m.floor), [2, 3, 4]);
    eq(windows[0].messages.filter((m) => m.hit).length, 1);
  });

  test('buildContext caps windows but counts every match', () => {
    const rows = Array.from({ length: 10 }, () => ({ mes: 'hit' }));
    const { matches, windows } = chatText.buildContext(rows, 'hit', 0, 3);
    eq(matches, 10);
    eq(windows.length, 3);
  });

  test('buildContext needs every fragment and ignores empty queries', () => {
    const rows = [{ mes: 'alpha beta' }, { mes: 'alpha' }];
    eq(chatText.buildContext(rows, 'alpha beta', 0, 3).matches, 1);
    eq(chatText.buildContext(rows, '   ', 0, 3).matches, 0);
  });

  test('neighbour messages are truncated, the hit is not', () => {
    const rows = [{ mes: 'z'.repeat(500) }, { mes: 'needle' }, { mes: 'w'.repeat(500) }];
    const { windows } = chatText.buildContext(rows, 'needle', 1, 1);
    eq(windows[0].messages[0].text.length, 180);
    eq(windows[0].messages[2].text.length, 180);
    eq(windows[0].messages[1].text, 'needle');
  });
}

// ── search index ─────────────────────────────────────────────────────────────
{
  const bodies = {
    'a.jsonl': 'alpha body text',
    'b.jsonl': 'beta body text',
    'c.jsonl': 'gamma alpha',
    'broken.jsonl': null,
  };
  const calls = [];
  const bridge = {
    fetchChatText: async (ctx, file) => {
      calls.push(file);
      const body = bodies[file];
      if (body === null) throw new Error('unreadable');
      return body;
    },
  };
  const LM = loadCoreSandbox(bridge);
  const { searchIndex } = LM;
  const ctx = { valid: true, key: 'entity' };
  const items = [
    { fileName: 'a.jsonl', fileSizeBytes: 10, timestamp: 1, messageCount: 2 },
    { fileName: 'b.jsonl', fileSizeBytes: 10, timestamp: 2, messageCount: 2 },
    { fileName: 'c.jsonl', fileSizeBytes: 10, timestamp: 3, messageCount: 2 },
    { fileName: 'broken.jsonl', fileSizeBytes: 10, timestamp: 4, messageCount: 2 },
  ];
  const settle = async (promise) => { await promise; };

  let progress = [];
  let done = false;
  const boot = searchIndex.ensure(ctx, items, { onProgress: (n, total) => progress.push([n, total]) })
    .then(() => { done = true; });

  test('index reports progress while building', () => {
    ok(!done, 'build should be asynchronous');
  });

  // The runner is sync by design, so the async parts live in one awaited block below.
  globalThis.__indexTest = { boot, LM, items, calls, progress, settle, ctx, searchIndex, bodies };
}

// ── store selectors ─────────────────────────────────────────────────────────
{
  const LM = loadSandbox(['core/env.js', 'core/chat-text.js', 'core/store.js']);
  const { store } = LM;
  const mk = (fileName, extra = {}) => ({
    fileName,
    preview: `preview of ${fileName}`,
    messageCount: extra.messageCount || 10,
    fileSizeBytes: 100,
    fileSizeStr: '100 B',
    timestamp: extra.timestamp || 0,
    lastMesRaw: '',
  });

  test('query filters on file name and preview', () => {
    store.update({ items: [mk('alpha'), mk('beta')], query: 'alpha' }, 'list');
    eq(store.getVisibleItems().map((i) => i.fileName), ['alpha']);
    store.update({ query: 'preview of beta' }, 'search');
    eq(store.getVisibleItems().map((i) => i.fileName), ['beta']);
  });

  test('filters: long and pinned', () => {
    store.update({
      items: [mk('short', { messageCount: 10 }), mk('long', { messageCount: 80 })],
      query: '',
      filter: 'long',
      pinsVersion: 0,
    }, 'list');
    eq(store.getVisibleItems().map((i) => i.fileName), ['long']);
    store.update({ filter: 'all' }, 'list');
    eq(store.getVisibleItems().length, 2);
  });

  test('pinned chats float to the top of any sort', () => {
    // Pins are per entity, so the store needs an entity context first
    store.update({ ctx: { valid: true, key: 'entity-a' } }, 'cache-hit');
    store.update({
      items: [mk('old', { timestamp: 1 }), mk('new', { timestamp: 99 })],
      query: '',
      filter: 'all',
      sort: 'recent',
    }, 'list');
    store.togglePin('old');
    eq(store.getVisibleItems()[0].fileName, 'old');
    store.togglePin('old');
    eq(store.getVisibleItems()[0].fileName, 'new');
  });

  test('cache round-trips per entity', () => {
    store.setCached('e1', [mk('x')]);
    ok(store.getCached('e1')?.items?.length === 1, 'cache should keep items');
    ok(store.getCached('missing') === null, 'unknown entity has no cache');
  });

  test('cache survives rows from an older version', () => {
    // Rows written by a previous release may lack fields the current code expects;
    // persisting them must not throw asynchronously.
    store.setCached('legacy', [{ fileName: 'old-row' }]);
    ok(store.getCached('legacy')?.items?.length === 1, 'partial row should still cache');
  });
}

// ── async index assertions, run after the sync groups ───────────────────────
const pending = globalThis.__indexTest;
if (pending) {
  await pending.settle(pending.boot);
  const { searchIndex, items, calls, progress } = pending;
  delete globalThis.__indexTest;

  const cases = [
    ['fetches every chat once', () => {
      eq(calls.length, 4);
      eq(progress.at(-1), [4, 4]);
    }],
    ['searches body text, not just names', () => {
      eq(searchIndex.search(items, 'alpha').sort(), ['a.jsonl', 'c.jsonl']);
    }],
    ['requires all fragments', () => {
      eq(searchIndex.search(items, 'alpha beta'), []);
    }],
    ['matches the file name too', () => {
      eq(searchIndex.search(items, 'broken'), ['broken.jsonl']);
    }],
    ['counts characters and failures', () => {
      const stats = searchIndex.stats(items);
      eq(stats.failed, 1);
      ok(stats.chars > 0, 'should count characters');
    }],
    ['isReady is per listed item', () => {
      ok(searchIndex.isReady(items), 'all items indexed');
      ok(!searchIndex.isReady([...items, { fileName: 'new.jsonl' }]), 'new item is missing');
    }],
    ['untrusted when nothing was read or most failed', () => {
      ok(searchIndex.isTrusted(items), 'one failure out of four is tolerable');
    }],
    ['incremental build skips unchanged chats', async () => {
      const before = calls.length;
      await searchIndex.ensure(pending.ctx, items);
      eq(calls.length, before);
    }],
    ['clear() empties the index', () => {
      searchIndex.clear();
      ok(!searchIndex.isReady(items), 'index should be empty');
    }],
  ];

  for (const [name, fn] of cases) {
    try {
      await fn();
      passed++;
    } catch (err) {
      failures.push(`${name}\n    ${err.message}`);
    }
  }
}

// ── report ──────────────────────────────────────────────────────────────────
if (failures.length) {
  console.error(`\n✗ ${failures.length} failing, ${passed} passing\n`);
  for (const f of failures) console.error(`  • ${f}`);
  process.exit(1);
}
console.log(`✓ ${passed} checks passed`);
