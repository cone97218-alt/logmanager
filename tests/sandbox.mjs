// Minimal browser stand-in: just enough DOM/Web APIs for the pure modules to boot.
// Everything here throws when a test would otherwise depend on the real browser, so a
// unit test can never silently pass because of a stub side effect.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const SRC_DIR = path.resolve(__dirname, '..', 'src');

function makeElement() {
  return {
    style: {},
    dataset: {},
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    children: [],
    href: '',
    innerHTML: '',
    textContent: '',
    value: '',
    appendChild() {},
    remove() {},
    addEventListener() {},
    removeEventListener() {},
    setAttribute() {},
    getAttribute: () => null,
    querySelector: () => null,
    querySelectorAll: () => [],
  };
}

export function makeHost() {
  const store = new Map();
  return {
    document: {
      createElement: () => makeElement(),
      createElementNS: () => makeElement(),
      getElementById: () => null,
      querySelector: () => null,
      querySelectorAll: () => [],
      addEventListener() {},
      body: makeElement(),
      head: makeElement(),
    },
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => { store.set(k, String(v)); },
      removeItem: (k) => { store.delete(k); },
    },
    sessionStorage: {
      getItem: () => null,
      setItem() {},
      removeItem() {},
    },
    innerWidth: 1280,
    innerHeight: 800,
    location: { href: 'http://localhost:8000/' },
    setTimeout: (fn, ms) => setTimeout(fn, ms),
    clearTimeout: (id) => clearTimeout(id),
    queueMicrotask,
    URL: { createObjectURL: () => 'blob:stub', revokeObjectURL() {} },
    Blob: class BlobStub {},
    // Left undefined on purpose: modules must degrade gracefully without a Worker
    Worker: undefined,
    structuredClone,
  };
}

/**
 * Evaluate source modules in bundle order inside one function scope, exactly like the
 * shipped IIFE does, and hand back the resulting `LM` namespace.
 *
 * @param {string[]} rels module paths relative to src/
 * @param {{ injections?: Record<string,string>, inject?: object }} opts
 *   `injections[rel]` runs right before that module (used to stub LM.bridge etc.);
 *   `inject` is the object that snippet can read.
 */
export function loadSandbox(rels, { injections = {}, inject = {} } = {}) {
  const parts = ["'use strict';", 'const LM = {};'];
  for (const rel of rels) {
    const code = fs.readFileSync(path.join(SRC_DIR, rel), 'utf8');
    if (injections[rel]) parts.push(injections[rel]);
    parts.push(code);
  }
  parts.push('return LM;');
  // eslint-disable-next-line no-new-func
  const factory = new Function('globalScope', '__inject', parts.join('\n'));
  return factory(makeHost(), inject);
}

/** Load the pure logic modules: env, text helpers, store, then the search index. */
export function loadCoreSandbox(bridgeStub) {
  return loadSandbox(
    ['core/env.js', 'core/chat-text.js', 'core/store.js', 'core/search-index.js'],
    {
      injections: { 'core/search-index.js': 'LM.bridge = __inject.bridge;' },
      inject: { bridge: bridgeStub },
    }
  );
}
