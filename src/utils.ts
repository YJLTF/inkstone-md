export function isAbsolutePath(p: string): boolean {
  return /^[a-zA-Z]:[\\/]/.test(p) || p.startsWith("\\\\") || p.startsWith("/");
}

export function posixNormalize(p: string): string {
  const isAbs = p.startsWith("/");
  const parts = p.split("/");
  const out: string[] = [];
  for (const part of parts) {
    if (part === "" || part === ".") continue;
    if (part === "..") out.pop();
    else out.push(part);
  }
  return (isAbs ? "/" : "") + out.join("/");
}

export function slugify(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\w\u4e00-\u9fa5-]/g, '')
    .replace(/-+/g, '-');
}

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
}

export function getFileName(path: string): string {
  return path.split(/[/\\]/).pop() ?? path;
}

/**
 * 把任意换行风格(CRLF / CR)统一为 LF。
 * textarea 会把 value 里的 \r\n、\r 规范化成 \n(JS 设置也如此),content 若保留 \r
 * 会让所有按字符偏移定位的功能(搜索/大纲跳转/表格回写)整体漂移 —— 必须在进 tab 前统一。
 */
export function normalizeTextEol(text: string): string {
  return text.replace(/\r\n?/g, "\n");
}

/** 探测文本的主导换行风格:含 CRLF 即视为 CRLF 文件(保存时还原用) */
export function detectTextEol(text: string): 'lf' | 'crlf' {
  return /\r\n/.test(text) ? 'crlf' : 'lf';
}

/** 按 tab 记录的换行风格把 LF 内容序列化为落盘文本 */
export function serializeWithEol(content: string, eol: 'lf' | 'crlf'): string {
  return eol === 'crlf' ? content.replace(/\n/g, "\r\n") : content;
}

export function getMimeFromExt(ext: string): string {
  const map: Record<string, string> = {
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    gif: "image/gif",
    webp: "image/webp",
    svg: "image/svg+xml",
    bmp: "image/bmp",
    ico: "image/x-icon",
  };
  return map[ext.toLowerCase()] || "application/octet-stream";
}

export function bytesToBase64(bytes: number[]): string {
  const arr = new Uint8Array(bytes);
  let binary = "";
  const chunk = 8192;
  for (let i = 0; i < arr.length; i += chunk) {
    binary += String.fromCharCode.apply(null, Array.from(arr.subarray(i, i + chunk)));
  }
  return btoa(binary);
}

export async function fetchAsDataUri(url: string): Promise<string | null> {
  try {
    const resp = await fetch(url, { mode: "cors" });
    if (!resp.ok) return null;
    const blob = await resp.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

// ===== mermaid 主题色板(预览 reinitMermaid 与导出 mermaidInitScript 共用) =====

/**
 * 生成 mermaid 的 themeVariables(theme: 'base' 专用),预览与导出共用同一份逻辑。
 * 采用 mermaid 经典淡紫风格(用户偏好):淡紫节点填充 + 紫色细描边 + 深灰连线,
 * 类似代码高亮主题,图表配色独立于应用主题,不随四套主题强调色变化;
 * 暗色为紫色系适配版。导出时静态内嵌进导出物(与 captureCurrentTheme 同思路)。
 */
export function buildMermaidThemeVariables(dark: boolean): Record<string, string> {
  if (dark) {
    // 暗色:深紫节点 + 淡紫文字,连线亮灰,与 #1f2937 面板底色协调
    const nodeFill = "#2e2e50";
    const nodeBorder = "#9370DB";
    const nodeText = "#ECECFF";
    const text = "#e5e5e5";
    const line = "#aaaaaa";
    return {
      fontSize: "15px",
      background: "transparent",
      textColor: text,
      titleColor: text,
      primaryColor: nodeFill,
      primaryTextColor: nodeText,
      primaryBorderColor: nodeBorder,
      mainBkg: nodeFill,
      nodeBorder: nodeBorder,
      secondaryColor: "#3a3a5c",
      tertiaryColor: "#26264a",
      lineColor: line,
      edgeLabelBackground: "#1f2937",
      clusterBkg: "#27274a",
      clusterBorder: "#4a4a6a",
      actorBkg: nodeFill,
      actorBorder: nodeBorder,
      actorTextColor: nodeText,
      actorLineColor: "#666666",
      signalColor: "#bbbbbb",
      signalTextColor: text,
      labelBoxBkgColor: nodeFill,
      labelBoxBorderColor: nodeBorder,
      labelTextColor: nodeText,
      loopTextColor: text,
      noteBkgColor: nodeFill,
      noteTextColor: text,
      noteBorderColor: nodeBorder,
    };
  }
  // 亮色:mermaid 经典配色(#ECECFF 填充 / #9370DB 描边 / #333 连线)
  const nodeFill = "#ECECFF";
  const nodeBorder = "#9370DB";
  const text = "#333333";
  const line = "#333333";
  return {
    fontSize: "15px",
    background: "transparent",
    textColor: text,
    titleColor: text,
    primaryColor: nodeFill,
    primaryTextColor: text,
    primaryBorderColor: nodeBorder,
    mainBkg: nodeFill,
    nodeBorder: nodeBorder,
    secondaryColor: "#F5F5FF",
    tertiaryColor: "#ECECFF",
    lineColor: line,
    edgeLabelBackground: "#ffffff",
    clusterBkg: "#F8F8FF",
    clusterBorder: "#b3b3d9",
    actorBkg: nodeFill,
    actorBorder: nodeBorder,
    actorTextColor: text,
    actorLineColor: "#999999",
    signalColor: line,
    signalTextColor: text,
    labelBoxBkgColor: nodeFill,
    labelBoxBorderColor: nodeBorder,
    labelTextColor: text,
    loopTextColor: text,
    noteBkgColor: nodeFill,
    noteTextColor: text,
    noteBorderColor: nodeBorder,
  };
}

/**
 * 把纯 M/L 折线的直角拐点圆化(elk 正交路由连线专用后处理):
 * 每个拐点向前后各收缩 radius,插入二次贝塞尔(Q)圆弧,呈"直线段 + 圆角弯"风格;
 * 含曲线命令(C/Q/A/S/T)或点数不足的 path 原样返回,不影响其他图形。
 * 必须自包含(不引用外部变量),因为导出链通过 toString() 内嵌进导出物脚本。
 */
export function roundPolylineCorners(d: string, radius = 10): string {
  const re = /([ML])\s*(-?[\d.]+)[,\s]+(-?[\d.]+)/gi;
  const stripped = d.replace(re, "").trim();
  if (/[^,\s]/.test(stripped)) return d;
  const pts: Array<[number, number]> = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(d))) pts.push([parseFloat(m[2]), parseFloat(m[3])]);
  if (pts.length < 3) return d;
  const fmt = (n: number) => Math.round(n * 100) / 100;
  let out = `M${fmt(pts[0][0])},${fmt(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, py] = pts[i];
    const inLen = Math.hypot(px - pts[i - 1][0], py - pts[i - 1][1]);
    const outLen = Math.hypot(pts[i + 1][0] - px, pts[i + 1][1] - py);
    if (inLen < 0.01 || outLen < 0.01) {
      out += `L${fmt(px)},${fmt(py)}`;
      continue;
    }
    const shrink = Math.min(radius, inLen / 2, outLen / 2);
    const inX = px - ((px - pts[i - 1][0]) / inLen) * shrink;
    const inY = py - ((py - pts[i - 1][1]) / inLen) * shrink;
    const outX = px + ((pts[i + 1][0] - px) / outLen) * shrink;
    const outY = py + ((pts[i + 1][1] - py) / outLen) * shrink;
    out += `L${fmt(inX)},${fmt(inY)}Q${fmt(px)},${fmt(py)} ${fmt(outX)},${fmt(outY)}`;
  }
  const last = pts[pts.length - 1];
  out += `L${fmt(last[0])},${fmt(last[1])}`;
  return out;
}
