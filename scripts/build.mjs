import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const srcDir = path.join(rootDir, 'src');
const distDir = path.join(rootDir, 'dist');
const loaderDir = path.join(rootDir, 'loader');

const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));

/**
 * Ordered module list bundled into a single self-contained IIFE for Tavern Helper.
 * Each source file attaches its exports onto the shared local `LM` namespace object.
 */
const MODULE_ORDER = [
  'core/env.js',
  'core/covers.js',
  'ui/icons.js',
  'core/st-bridge.js',
  'core/store.js',
  'core/search-index.js',
  'core/hot-reload.js',
  'ui/base-styles.js',
  'ui/theme-engine.js',
  'themes/veil-atelier.js',
  'themes/ins-lux.js',
  'themes/x-timeline.js',
  'themes/ph-hub.js',
  'themes/paper-journal.js',
  'themes/pica-comic.js',
  'themes/nature-journal.js',
  'themes/ao3-archive.js',
  'themes/jjwxc.js',
  'ui/renderer.js',
  'ui/entry-hook.js',
  'index.js',
];

function build() {
  fs.mkdirSync(distDir, { recursive: true });
  fs.mkdirSync(loaderDir, { recursive: true });

  const chunks = [];
  for (const rel of MODULE_ORDER) {
    const fullPath = path.join(srcDir, rel);
    if (!fs.existsSync(fullPath)) {
      throw new Error(`Missing source module: ${rel}`);
    }
    const code = fs.readFileSync(fullPath, 'utf8').trim();
    chunks.push(`  // === MODULE: ${rel} ===\n${indent(code, 2)}`);
  }

  const buildTime = new Date().toISOString();
  const body = chunks.join('\n\n');
  const hash = crypto.createHash('sha256').update(body).digest('hex').slice(0, 10);
  const versionTag = `${pkg.version}+${hash}`;

  const bundle = `/*!
 * ST LogManager v${versionTag}
 * Built: ${buildTime}
 * Repo: https://github.com/cone97218-alt/logmanager
 */
(function (globalScope) {
  'use strict';

  const LM = {
    VERSION: ${JSON.stringify(pkg.version)},
    BUILD_HASH: ${JSON.stringify(hash)},
    BUILD_TIME: ${JSON.stringify(buildTime)},
    REPO: 'cone97218-alt/logmanager',
    BRANCH: 'main',
  };

${body}
})(typeof window !== 'undefined' ? window : globalThis);
`;

  const bundlePath = path.join(distDir, 'logmanager.bundle.js');
  fs.writeFileSync(bundlePath, bundle, 'utf8');

  const versionJson = {
    version: pkg.version,
    buildHash: hash,
    buildTime,
    bundle: 'dist/logmanager.bundle.js',
    size: Buffer.byteLength(bundle, 'utf8'),
  };
  fs.writeFileSync(path.join(distDir, 'version.json'), JSON.stringify(versionJson, null, 2) + '\n', 'utf8');

  // Also sync Tavern Helper JSON wrapper from loader/loader.js if it exists
  const loaderJsPath = path.join(loaderDir, 'loader.js');
  if (fs.existsSync(loaderJsPath)) {
    const loaderCode = fs.readFileSync(loaderJsPath, 'utf8');
    const loaderJson = {
      type: 'script',
      enabled: true,
      name: 'ST聊天记录管理美化 (LogManager · 远程热加载)',
      id: 'st-logmanager-remote-loader-v1',
      content: loaderCode,
      info: '自动从 GitHub (cone97218-alt/logmanager) 远程拉取并实时热加载 ST 聊天记录管理美化脚本。覆盖原生「管理聊天文件」入口，支持多套主题与自定义补丁。',
      button: {
        enabled: false,
        buttons: [],
      },
      data: {},
      export_with: {
        data: true,
        button: true,
      },
    };
    fs.writeFileSync(
      path.join(loaderDir, 'logmanager-loader.json'),
      JSON.stringify(loaderJson, null, 2) + '\n',
      'utf8'
    );
  }

  console.log(`[build] dist/logmanager.bundle.js (${(versionJson.size / 1024).toFixed(1)} KB) v${versionTag}`);
}

function indent(str, spaces) {
  const pad = ' '.repeat(spaces);
  return str
    .split('\n')
    .map((line) => (line.length ? pad + line : line))
    .join('\n');
}

build();
