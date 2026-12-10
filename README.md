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
- 每次更新都做**完整性校验**：下载到的脚本必须自带 `BUILD_HASH`，且与 `version.json` 一致才会被执行和写入缓存。哈希与内容对不上的缓存（旧版本加载器可能写坏）会在启动时被丢弃并重新下载，不会把安装永久钉死在旧版本。
- 你也可以在界面右上角点击「主题与补丁工坊」底部的闪电图标（或 **Shift + 点击刷新按钮**）立即强制从 GitHub 热重载最新版本，**无需刷新酒馆页面**。

## 接管其他脚本的聊天操作

面板打开时，其他脚本对聊天存档的重命名与删除也可以由我们来应答（设置里可分别关闭）：

- **重命名**：酒馆给扩展的唯一公开接口是 `SillyTavern.getContext()`，我们只在这里接管——通过它发起重命名的脚本会看到本面板的输入框，确认后走我们自己的重命名路径，失败才退回酒馆实现。
- **删除**：酒馆没有把删除暴露给扩展，唯一钩子是 `DELETE /api/chats/delete`、`DELETE /api/backups/delete`。开启后会先询问；**取消时只能回一个「成功但什么也没删」的响应**，因为 HTTP 层面无法告诉调用方「被否决」。这是有意接受的取舍，不是遗漏。

三条边界必须写清楚：

1. **面板关闭时不接管。** 没人看得见的弹窗不能挡在别人的操作前面。
2. **不替换 `window.confirm` / `window.prompt`。** 它们是同步接口，我们的弹窗是异步的，强行替换只能「假装用户点了确定」，语义就坏了。
3. **拦不住直接 `import` 酒馆内部模块的脚本。** ESM 绑定无法从外部改写。

## 编写自定义补丁 / 扩展新主题

- **CSS 补丁**：所有结构均带有稳定的 `data-lm-part` 钩子（`shell`、`hero`、`timeline`、`controls`、`feed`、`card`、`peek`、`batch-dock`、`studio`）和 `--lm-*` CSS 变量，参见 [`patches/example-obsidian-gold.css`](./patches/example-obsidian-gold.css)。
- **JS 主题补丁**：通过 `api.registerTheme({ id, name, description, icon, css, capabilities, slots })` 可直接注册全新风格甚至覆写 `renderHero` / `renderCard` 结构，参见 [`patches/example-noir-glass.js`](./patches/example-noir-glass.js)。
- **能力位**：主题若自带专属看板，声明 `capabilities: { statsBoard: true }` 即可让核心渲染器把列表区交给它，无需修改核心代码。

## 源码结构

```
src/
  index.js            入口：清理旧实例、注册主题、暴露 window.STLogManager
  core/
    env.js            宿主检测、存储、格式化、toast、隐藏标签过滤器
    chat-text.js      纯文本工具（命中裁剪、上下文窗口）—— 有单测
    st-bridge.js      酒馆 API 封装、peek worker、会话上下文
    store.js          状态、SWR 缓存、置顶、派生选择器（记忆化）
    search-index.js   本地全文索引（增量、失败标记、可信度）—— 有单测
    covers.js         每档封面（IndexedDB）
    hot-reload.js     GitHub 版本比对与热重载
  ui/
    renderer.js       列表主视图、事件分发、打开/关闭流程
    studio.js         主题与补丁工坊抽屉
    picker.js         跨角色切换器
    peek.js           剧情速览 + 备份预览
    dialogs.js        自绘确认/输入弹窗
    theme-engine.js   主题注册、补丁注入
    base-styles.js    CSS 聚合器（真实样式在 styles/ 下分片）
    styles/*.js       按界面区域拆分的 CSS
  themes/             9 套皮肤（各自的 CSS + 可选 card/hero/picker 渲染）
tests/                零依赖单测与打包一致性检查（npm test）
```

模块顺序由 `scripts/build.mjs` 的 `MODULE_ORDER` 决定，测试会强制「src 下每个文件都必须在其中」，漏加会直接失败。

## 为什么不引入打包器

「必须单文件分发」和「不能用打包器」是两件事——esbuild / rollup 这类工具完全可以用，它们的作用正是把依赖打进单文件。本项目**暂时不用**，这是一个有代价的选择，不是平台限制：

- **换来的**：克隆仓库后零安装即可构建与测试（`node scripts/build.mjs`，没有 node_modules、没有 lockfile）；产物可以逐行阅读和 diff；`buildHash` 只由源码内容决定，因此「同一哈希 = 同一份代码」在任何机器上都成立。
- **付出的**：模块之间靠 `LM` 命名空间串联，加载顺序由 `MODULE_ORDER` 手工维护（由测试兜底）；产物未压缩（508 KB，gzip 约 103 KB）；没有 tree-shaking。
- **什么时候该换**：需要引入 npm 依赖、或想把模块关系改成真正的 ESM `import` 时。迁移成本大约是「一条 esbuild 命令 + 把 35 个文件改成 import/export」，迁移后 `MODULE_ORDER` 及其测试可以整体删除。

## 本地构建与测试

零外部依赖，仅需 Node.js 18+：

```bash
node scripts/build.mjs   # 生成 dist/ 与 loader/ 产物
node tests/run.mjs       # 静态检查 + 纯逻辑单元测试
node scripts/build.mjs && node tests/run.mjs   # 一条命令跑完（npm run check 同义）
```

测试覆盖四块，且全部零依赖、可在 CI 里跑：

1. **打包一致性**：`src/` 下每个文件都必须出现在 `MODULE_ORDER` 中、都能独立解析、`dist/` 与源码哈希一致（防止忘记构建就提交）。
2. **发布完整性**：`version.json` 的体积与哈希必须与产物一致；`loader/logmanager-loader.json` 必须与 `loader.js` 同步（防止改了加载器忘了重新打包）。
3. **纯逻辑单元**：标签过滤、正文上下文抽取、全文索引、列表选择器。
4. **人工验收脚本**：真实酒馆里的交互验证脚本放在仓库外的 `_tools/lm-preview/`，不参与构建。

