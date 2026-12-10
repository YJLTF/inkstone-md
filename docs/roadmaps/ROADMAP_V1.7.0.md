# InkStone MD V1.7.0 发布记录 —— mermaid 修复/美化与依赖现代化

> **背景**:用户报告打开 mermaid 教程文档渲染失败(`UnknownDiagramError`),排查中连环发现两处渲染缺陷;修复过程中顺带完成 mermaid 图表美化,并应用户要求做一轮全链路依赖升级审计。
>
> 本期无新增语法/面板,Rust 端仅增一个 capability(`core:window:allow-set-theme`),无新命令、无插件变更。

## 一、版本基线

| 项 | 1.6.0 | 1.7.0 |
|---|---|---|
| 三处 version(package.json / Cargo.toml / tauri.conf.json) | 1.6.0 | **1.7.0** |
| Tag | `v1.6.0` 已存在 | `v1.7.0`(指向 main 合并提交) |

## 二、mermaid 渲染修复(三连 bug)

| # | 现象 | 根因 | 修复 |
|---|---|---|---|
| 1 | 打开含 mermaid 的文档报 `UnknownDiagramError` | `highlight` 行号包装(`<div class="line">`)污染占位容器捞取的源码,类型检测认不出 `graph` | mermaid 语言跳过行号包装(`utils/markdown.ts`) |
| 2 | 修复 1 后渲染成功但预览空白 | 同一 renderedHTML 挂进纯预览/分栏两份 `v-show` 预览,`data-id` 相同;串行 `mermaid.render` 同 id 时 mermaid 先移除 DOM 中同名 SVG,先渲染的预览被清空且已标记不再恢复 | render id 加容器索引后缀(`App.vue`) |
| 3 | 节点标签含双引号(如 `A["文本"]`)渲染失败 | 占位容器还原转义漏 `&quot;` | 还原链补齐 |

排查工具:node 复现脚本(对照污染/干净文本的 detectType 行为)+ 浏览器跑应用本体 hook `mermaid.render` 抓调用记录 + `MutationObserver` 抓 DOM 时间线。

## 三、mermaid 图表美化(用户新需求)

- **配色**:mermaid 经典淡紫风格(#ECECFF 节点 / #9370DB 描边 / #333 连线 / 实心箭头),暗色为紫色系适配;图表配色独立于应用主题(与代码高亮主题同理),色板 `buildMermaidThemeVariables` 预览与导出共用
- **连线**:`flowchart.curve: 'stepAfter'` 正交折线 + `roundPolylineCorners` 后处理圆化拐角(10px),直线段 + 圆角弯;曾实验 `defaultRenderer: 'elk'`,因 elk 重排分支顺序且圆角不可配而弃用
- **投影**:节点形状元素 `drop-shadow` 立体卡片感(纯 CSS,不动图内样式)

## 四、依赖现代化(用户要求)

| 依赖 | 1.6.0 → 1.7.0 | 关键点 |
|---|---|---|
| mermaid | 10.9.0 → **12.4.1** | 渲染管线重构,全链路实测兼容 |
| KaTeX | 0.16.47 → **0.19.1** | 公式命令扩充;fence 输出结构实测不变 |
| markdown-it | 14.2.0 → **15.0.3** | fence 输出结构实测不变(mermaid 正则依赖) |
| TailwindCSS | 3.4.19 → **4.3.5** | cascade layers 迁移(见下),删 postcss/autoprefixer |
| vue-tsc | 2.2.12 → **3.4.1** | 诊断提速;TypeScript 保持 5.9(TS 7 原生版无 tsc JS API,vue-tsc 未适配) |
| Vue / Vite / hljs / @lucide/vue | patch/minor | 3.5.47 / 8.4.2 / 11.12.0 / 1.89.0 |
| Tauri(JS + Rust) | 双侧同步 **2.13.0** | `cargo check` 通过 |

**Tailwind 4 迁移要点**:darkMode class → `@custom-variant dark`;裸 `rounded`/`shadow` → `rounded-sm`/`shadow-sm`;`flex-shrink-0` → `shrink-0`;`style.css` 自定义样式必须归 `@layer base/components`(cascade layers 下未分层样式压过全部 utility);`@tailwindcss/vite` 替代 PostCSS 链(删 postcss/autoprefixer)。

## 五、原生主题跟随(深色模式体验)

- `color-scheme: light/dark` 按 `.dark` 声明:主题下拉弹层等原生控件跟随
- `syncWindowTheme`:切换亮暗/启动恢复时 Tauri `setTheme` 同步窗口,Windows 上**标题栏与原生菜单栏**一并变深(实测覆盖面比文档描述更全);新增 capability `core:window:allow-set-theme`

## 六、遗留项

- TypeScript 7:等 vue-tsc/content-mapper 官方 stable 后一次性切 A 方案(TS 7.1 content mapper,配置三行),当前保持 5.9.3 + vue-tsc 3.4.1
- mermaid 12 的 stepAfter 拐角圆角依赖 `roundPolylineCorners` 后处理;若未来 mermaid 原生支持 rounded orthogonal 可移除
- 导出物内的 mermaid 依赖 UMD 全量(不含 elk 布局),当前管线未用 elk,无影响
