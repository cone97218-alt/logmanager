# ST LogManager · 酒馆聊天记录管理美化与性能优化

专为 SillyTavern（酒馆）打造的高性能、杂志画报级聊天记录管理替代界面，通过**酒馆助手（JS-Slash-Runner）**实现**远程自动更新与实时热加载**。

## 核心亮点

- **无感接管原入口**：不新增任何按钮，直接覆盖原生「管理聊天文件（`#option_select_chat`）」入口，完整支持单人角色与群聊。
- **0ms 秒开 & 丝滑流畅**：
  - **SWR 本地缓存**：点开即刻渲染，后台静默差量同步，彻底告别原生每次打开都要阻塞等待后端串行扫盘 1~5 秒的卡顿。
  - **两级搜索**：输入即刻 0ms 本地筛选标题与预览；一键切换全文深度检索（带 `AbortController` 防竞态）。
  - **原地无闪烁操作**：原地双击/按钮内联重命名、卡片内确认删除（彻底干掉原生关窗 + 死等 2 秒重载）、多选批量删除/导出、拖拽 `.jsonl/.json` 直接导入。
  - **剧情速览（Live Peek）**：内置侧边/双栏速览，直接预览任意存档的末尾对话，无需盲目加载。
- **纯图标交互美学**：按钮采用精挑细选的 **Font Awesome 6 Free** 开源图标，零原生彩色 Emoji；配色通过 `color-mix()` 与 `contrast-color()` 100% 自适应你的 SillyTavern SmartTheme（深色/浅色/毛玻璃主题无缝融合）。
- **多套主题 + 热插拔补丁系统**：
  - 内置 **Veil Atelier（杂志画报风：全幅渐隐立绘 Hero + 衬线/等宽混排 + 交互式时间脉搏）** 与 **Ins-Lux（高定流光风：环形渐变头像 + 悬浮卡片）**。
  - 内置「主题与补丁工坊」，支持一键切换主题、随时添加远程/本地 **CSS 样式补丁** 或 **JS 主题/Slot 补丁** 实时热插拔。

## 安装方法（酒馆助手全局脚本）

1. 打开 SillyTavern -> 扩展 -> **酒馆助手（JS-Slash-Runner）** -> **全局脚本**。
2. 点击「导入脚本」，选择本仓库的 [`loader/logmanager-loader.json`](./loader/logmanager-loader.json)（或直接复制 [`loader/loader.js`](./loader/loader.js) 新建全局脚本并启用）。
3. 以后点击左下角菜单中的 **「管理聊天文件」** 即可体验。

## 实时热更新

- 脚本启动时秒级加载本地缓存，同时在后台比对 GitHub `dist/version.json`，有新版本自动无缝热替换。
- 你也可以在界面右上角点击「主题与补丁工坊」底部的闪电图标（或 **Shift + 点击刷新按钮**）立即强制从 GitHub 热重载最新版本，**无需刷新酒馆页面**。

## 编写自定义补丁 / 扩展新主题

- **CSS 补丁**：所有结构均带有稳定的 `data-lm-part` 钩子（`shell`、`hero`、`timeline`、`controls`、`feed`、`card`、`peek`、`batch-dock`、`studio`）和 `--lm-*` CSS 变量，参见 [`patches/example-obsidian-gold.css`](./patches/example-obsidian-gold.css)。
- **JS 主题补丁**：通过 `api.registerTheme({ id, name, description, icon, css, capabilities, slots })` 可直接注册全新风格甚至覆写 `renderHero` / `renderCard` 结构，参见 [`patches/example-noir-glass.js`](./patches/example-noir-glass.js)。
- **能力位**：主题若自带专属看板，声明 `capabilities: { statsBoard: true }` 即可让核心渲染器把列表区交给它，无需修改核心代码。

## 本地构建与测试

零外部依赖，仅需 Node.js 18+：

```bash
node scripts/build.mjs   # 生成 dist/ 与 loader/ 产物
node tests/run.mjs       # 静态检查 + 纯逻辑单元测试
node scripts/build.mjs && node tests/run.mjs   # 一条命令跑完（npm run check 同义）
```

测试覆盖三块，且全部零依赖、可在 CI 里跑：

1. **打包一致性**：`src/` 下每个文件都必须出现在 `MODULE_ORDER` 中、都能独立解析、`dist/` 与源码哈希一致（防止忘记构建就提交）。
2. **纯逻辑单元**：标签过滤、正文上下文抽取、全文索引、列表选择器。
3. **人工验收脚本**：真实酒馆里的交互验证脚本放在仓库外的 `_tools/lm-preview/`，不参与构建。

