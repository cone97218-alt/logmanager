// Example JS Theme Patch: Registers a 3rd custom theme ("Noir Glass") at runtime!
// 可直接在「主题与补丁工坊」中选择 JS 补丁并填入本文件 URL 实时热插拔。
if (api && typeof api.registerTheme === 'function') {
  api.registerTheme({
    id: 'noir-glass',
    name: 'Noir Glass',
    description: '极夜磨砂玻璃 · 细线高对比 · 极简聚焦',
    icon: 'fa-solid fa-moon',
    css: `
#st-lm-root[data-lm-theme="noir-glass"] [data-lm-part="shell"] {
  --lm-radius-shell: 18px;
  --lm-radius-card: 12px;
  border-color: color-mix(in srgb, var(--lm-ink) 16%, transparent);
}
#st-lm-root[data-lm-theme="noir-glass"] [data-lm-part="hero"] {
  min-height: 120px;
  padding: 14px 18px;
  border-bottom: 1px solid var(--lm-line);
}
#st-lm-root[data-lm-theme="noir-glass"] .lm-hero-bg {
  opacity: 0.35;
  filter: grayscale(0.8) contrast(1.1);
}
`,
  });
}
