# InkStone MD V1.7.1 发布记录 —— 搜索替换全面修复

> **背景**:用户报告 Ctrl+F 搜索替换三大问题:①搜索框每输入一个字符就丢失聚焦无法连续输入;②编辑器内定位不对、选中文字错误、视图不跳转;③预览栏毫无反馈,搜索似乎只在编辑栏生效。本期为纯修复版本,无 Rust 端变更。

## 一、排查结论(逐条实测定位)

| # | 现象 | 根因(实测确认) |
|---|---|---|
| 1 | 输入丢焦 | `performSearch` → `highlightCurrentMatch` 无条件 `textarea.focus()`,200ms 防抖一到就抢走搜索框焦点,IME 组字也被打断 |
| 2a | 选中文字错误 | Blink 会把 textarea 的 value 规范化为 LF(实测 `"a\r\nb"` → `"a\nb"`,selection 上限同步收缩),而 `read_file` 原样保留 `\r\n` 进 `content` —— CRLF 文件里所有字符偏移每行漂移 1,搜索选中/大纲跳转/表格回写全部错位 |
| 2b | 视图不跳转 | 实测 Chromium `setSelectionRange` **不会滚动视图**(聚焦/失焦均如此,等待两帧 `scrollTop` 仍为 0) |
| 2c | 失焦选区不可见 | 实测 textarea 失焦后原生选区不着色(`::selection` 计算值为透明)——搜索框持焦期间编辑器内永远不会显示选区 |
| 3 | 预览无反馈 | 预览侧从未实现任何搜索高亮,仅有的 `setSelectionRange` 只作用于编辑器 |

排查工具:Vite dev + 应用本体(浏览器驱动)实测 Blink 行为,CRLF/滚动/失焦选区三组实验均以 DOM 实测 + 截图取证。

## 二、修复方案

### 1. 焦点解耦(问题 ①)
- 删除 `highlightCurrentMatch`,搜索全程不再触碰编辑器焦点;
- 编辑器内高亮改由 **EditorTextarea 镜像层**绘制(见下),定位滚动由 `revealCurrentMatch` 完成,均不涉及 focus。

### 2. EOL 归一化(问题 ②a)
- `normalizeTextEol`:打开文件(`openFile`)与拖入(`handleDrop`)统一 CRLF/CR → LF;标签页新增 `eol: 'lf' | 'crlf'` 记录原始风格,`serializeWithEol` 在保存/另存为/自动保存时还原 —— **不在用户文件里悄悄改写换行符**;
- content 与 textarea.value 从此严格同构,搜索/跳转/表格回写偏移全部对齐(顺带修好 CRLF 文件大纲跳转漂移)。

### 3. 编辑器镜像高亮层(问题 ②b②c)
- `EditorTextarea` 新增与 textarea 同排版的镜像 `<div>`(`white-space: pre-wrap` + `overflow-wrap: break-word`),按命中偏移把 content 切片包 `<mark>`,垫在文字下方(`color: transparent` 只留色块);
- 排版参数(内容宽度/内边距/滚动偏移)逐项从 textarea 实测同步(`ResizeObserver` + scroll 事件),长段落换行逐词对齐(截图回归验证);
- `revealCurrentMatch` 把当前命中滚到可视区中央:编辑器侧按镜像 mark 的 `offsetTop` 换算 `scrollTop`(只取**可见** shell 的 mark,隐藏容器的 offsetTop 恒为 0,全局 querySelector 会取错);顶/底边界 clamp。

### 4. 预览侧高亮(问题 ③)
- `applyPreviewSearch` 对两份 v-show 预览的 DOM 做文本节点遍历(TreeWalker),命中包 `<mark class="ink-search-hit">`,当前命中序号与编辑器对齐;
- 在 DOM 上操作而非渲染管线(v-html 内容与源码偏移无一一对应),**导出链不经过此处**;
- 跳过 `script / style / svg(mermaid)/ .katex-mathml`(SVG 命名空间无法包 HTML mark,MathML 是隐藏副本会污染序号);
- 当前命中随导航滚动居中(`scrollIntoView` instant 覆盖 `.preview-area` 的 smooth)。

### 5. 替换与交互打磨
- `replaceCurrent`:替换后立即重算并把指针推进到**替换点之后**的第一处命中(替换文本含搜索词时不再原地打转);
- `withCaretPreserved`:程序化改写 content 时保住编辑器光标(textarea 值整体替换后光标会跳到末尾);
- 搜索面板:搜索框 `Enter` / `Shift+Enter` 上下导航;`Aa` 切换区分大小写(默认不区分,`searchCaseSensitive` 持久化);`openSearch` 预填编辑器单行选区并全选;切标签页时对新文档重算而非清空;内容编辑后保持当前序号重算;`closeSearch` 焦点交还编辑器。

## 三、验证记录

- `npm run build`(vue-tsc + vite)通过;`cargo check` 通过(仅版本号变更);
- 浏览器实跑(dev server + 应用本体):
  - 逐字符输入 5 字符全程焦点保持在搜索框(修复①);计数 4/4 命中(不区分大小写含大写);
  - CRLF 文件拖入 → content 无 `\r`(修复②a);
  - Enter × 3 连续导航:当前命中始终在可视区、居中策略正确、焦点不丢(修复②b);
  - 镜像层长段落深处命中(w395)截图:色块与文字逐词对齐、当前命中描边、视图滚动到位(修复②c);
  - 预览高亮(纯预览/分栏各一份)、当前命中居中、Enter 导航跟随(修复③);
  - 替换当前(含中文)、全部替换、大小写切换(4→3 条)、Esc 前后内容编辑命中重算(3→4 条)、光标保持、选区预填 —— 全部通过;
- 浏览器 dev 环境的已知限制:Tauri IPC 缺失导致 `onMounted` 后半段(document 级快捷键注册)不执行,Ctrl+F / Esc 快捷键路径仅在 `npm run tauri dev` 原生窗口回归。

## 四、已知限制(遗留)

- 预览"当前命中"按序数与编辑器对齐:front-matter 元信息卡等衍生文本会使两边命中总数有 ±1~2 偏差,当前命中定位在预览侧为近似;后续可改为预览命中独立计数或按内容锚定;
- 预览高亮跳过 SVG(mermaid 图内文字不可高亮,编辑器可搜到 mermaid 源码);
- 打开即改写:HMR/大文件场景下镜像层重建为整段字符串拼接,万行级文档未做性能专项(与既有 250ms 渲染防抖同级);
- Escape 关闭搜索时焦点交还编辑器依赖 document 级 keydown(既有注册路径),浏览器 dev 环境无法覆盖。

## 四点五、发布当日补丁(同版本号重新发布)

用户实测报告"点击上一条/下一条/回车不定位跳转",复现定位为三个叠加问题,并入 1.7.1 重新发布:

| # | 现象 | 根因 | 修复 |
|---|---|---|---|
| 1 | 预览侧导航不跳转(编辑器正常) | watch 回调先 `revealCurrentMatch` 后 `applyPreviewSearch`,定位读到上一轮(或尚未创建)的 current 标记,永远慢一拍/不动 | 调整顺序:先刷新高亮再定位 |
| 2 | 分栏模式定位位置被拉走 | 程序化双端定位的 scroll 回声经滚动同步按比例回写,覆盖命中居中 | `revealSyncGuard` 150ms 静默(scroll 事件在渲染步骤早于 rAF 派发,reset 必须用宏任务定时器) |
| 3 | 浏览器 dev 快捷键/滚动同步全失效 | `onMounted` 的 Tauri `listen` 在无 IPC 环境抛错,同一 try 块内后续 document 级监听(快捷键/选区统计/滚动同步)全部未注册 | Tauri 专属监听独立 try 隔离,纯前端监听无条件注册 |

顺带:镜像层内层不再复用 `.editor-input` 类名(避免混入全局 `.editor-input` 查询);预览定位临时禁用 `scroll-behavior: smooth`。回归:中文长文档 + Enter/上一条/下一条,编辑器与预览双端逐步精确居中(纯预览/分栏),滚动同步双向恢复,Ctrl+F/Esc 在浏览器 dev 生效。commit `3b42552`,tag `v1.7.1` 重指向新提交。

## 五、文件变更清单

| 文件 | 变更 |
|---|---|
| `src/App.vue` | 搜索子系统重构:computeMatches/scheduleSearch/performSearch(去 focus)、revealCurrentMatch、applyPreviewSearch(+TreeWalker 标记)、replaceCurrent/replaceAll(指针推进/光标保持)、openSearch/closeSearch(预填/焦点归还)、EOL 归一化与序列化、editorSearchHits、相关 watch |
| `src/components/EditorTextarea.vue` | 新增搜索镜像高亮层(shell 包装 + overlay + 实测几何同步 + mirrorHtml) |
| `src/components/EditorPane.vue` | `searchHits` props 透传 |
| `src/components/SearchPanel.vue` | Enter/Shift+Enter、Aa 大小写切换按钮 |
| `src/components/ShortcutsModal.vue` | 快捷键表补搜索面板键位 |
| `src/style.css` | 镜像层样式(`.editor-shell` / `.editor-search-overlay` / 命中 mark,亮暗两版) |
| `src/assets/markdown-body.css` | 预览命中 mark 样式(复用 mark 基础样式,当前命中描边) |
| `src/types/index.ts` | `Tab.eol`、`SearchHit` |
| `src/utils.ts` | `normalizeTextEol` / `detectTextEol` / `serializeWithEol` |
| 三处版本号 | 1.7.0 → 1.7.1 |
