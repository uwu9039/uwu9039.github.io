// Links point to submissions and the exact revisions behind the examples.
// No live status badges here. GitHub is the source of truth for each review.
const gh = "https://github.com/";
// Each visit is pinned to a commit, so later PR revisions cannot silently
// change the file behind the experiment. The lab itself never fetches it.
export function shelfURL(project, lang) {
  const repo = new URL(project.merged || project.diff).pathname.slice(1);
  const url = new URL("https://uwu9039.github.io/repotown/");
  url.search = new URLSearchParams({ repo, library: "1", find: project.file, open: "1", lang });
  return url.href;
}

export const projects = {
  leaflet: {
    name: "Leaflet",
    file: "src/map/Map.js",
    tagline: ["地图边界", "Map bounds"],
    question: ["地图转了个角度，点去哪了？", "Where did the map pins go?"],
    lead: [
      "九个点都在黄色视窗里。把角度调到 45°，看看用 getBounds() 筛选会漏掉哪几个点。",
      "All nine pins are inside the yellow viewport. An app filtering by getBounds() would drop the ones outside the dashed box. Try 45°.",
    ],
    explain: [
      "只换算一条对角线两端的经纬度，可能错过最北和最南的角。补丁把四个角都算进去。",
      "The original calculation unprojects two opposite corners. With rotated axes, either of the other corners can be the northernmost point. The patch checks all four.",
    ],
    test: [
      "三个浏览器引擎各跑了 33 组旋转视窗。原版有 30 组漏点，补丁版为 0。另有 12 组轴对齐视窗，结果逐项一致。",
      "In each of three browser engines, 30 of 33 rotated views missed a sample before the patch and none did after it. Twelve axis-aligned views were unchanged.",
    ],
    scope: [
      "示例使用 400 × 400 的视窗、缩放级别 3 和旋转过的 SimpleCRS。图中以正北朝上显示视窗。四角法适合这里的线性变换，不能概括所有曲线投影。",
      "This north-up example uses a 400 × 400 viewport at zoom 3 with a rotated SimpleCRS. Corner extrema work for this linear transform. Curved edges can require other samples.",
    ],
    link: ["PR #10793", gh + "Leaflet/Leaflet/pull/10793"],
    diff: gh + "uwu9039/Leaflet/commit/ae477e98df2d91ac976d060d6e4e6ade77d00d80",
    icon: '<path fill="#6487ae" d="M1 3h5v11H1zM11 3h4v11h-4z"/><path fill="#92d9ad" d="M1 2h5v2H3v2H1zm0 7h2V7h3v6H3v1H1zm9-5h3V3h2v5h-3v2h3v3h-5z"/><path fill="#ffe4a0" d="M6 3h4v12H6z"/><path fill="#ff8987" d="M6 1h5v1h1v5h-1v1h-1v2H9v1H8v-1H7V8H6V7H5V2h1z"/><path fill="#fff5e2" d="M7 3h3v3H7z"/>',
  },
  fabric: {
    name: "Fabric.js",
    file: "packages/core/src/parser/applyViewboxTransform.ts",
    tagline: ["SVG 对齐", "SVG alignment"],
    question: ["没有缩放，怎么还会错位？", "How can an unscaled SVG shift?"],
    lead: [
      "两行画的是同一个方块。上面交给浏览器排版，下面按导入逻辑重画。试试 xMax，或把画布高度增加 1 像素。",
      "Both rows draw the same square. The browser lays out the top row. The bottom models the importer. Try xMax or add one pixel of height.",
    ],
    explain: [
      "100 × 100 的 viewBox 放进更宽的画布，即使缩放比例为 1，也可能需要平移。补丁让快速路径多看一眼剩余的空间。",
      "A 100 × 100 viewBox in a wider viewport may need translation even at scale 1. The patch also checks the unused space before skipping the transform.",
    ],
    test: [
      "以原生 SVG 的 getCTM() 为参照，Chromium 和 Firefox 各测 180 组。两边都从 38 组不符降至 0 组。Node 与这两个浏览器共通过 348 项解析器测试。",
      "Against native SVG getCTM(), 38 of 180 transforms differed before the patch and none differed after it in both Chromium and Firefox. There were 348 passing parser tests across Node and those two browsers.",
    ],
    scope: [
      "这里将 preserveAspectRatio 固定为 YMid meet，只变更横向对齐。偏差按照 SVG 坐标显示。问题报告和个人修复分支分别链接在上方。",
      "The example keeps YMid meet and varies horizontal alignment. Distance is in SVG viewport units. The links above lead to the issue and a fix on a personal fork.",
    ],
    link: ["Issue #11337", gh + "fabricjs/fabric.js/issues/11337"],
    diff: gh + "uwu9039/fabric.js/commit/f27e3b8c2a372cef506074066f46c7aac3d82fc9",
    icon: '<path fill="#a99cea" d="M2 3h12v10H2z"/><path fill="#3e417a" d="M3 4h10v8H3z"/><path fill="#ffa8bc" d="M5 8h1V7h1V6h2v1h1v1h1v2H5z"/><path fill="#ffdf8f" d="M1 2h3v3H1zm11 0h3v3h-3zM1 11h3v3H1zm11 0h3v3h-3z"/>',
  },
  echarts: {
    name: "Apache ECharts",
    file: "src/util/number.ts",
    tagline: ["百分比取整", "Rounding costs"],
    question: ["补齐最后一点百分比，要算多久？", "How long does rounding take?"],
    lead: [
      "饼图的百分比取整后，加起来可能不到 100%。为了补足差额，原函数每分配一个最小单位，就要重新找一遍最大的余数。",
      "Rounded pie labels may fall short of 100%. The original helper rescans all remainders for each extra rounding unit it awards.",
    ],
    explain: [
      "补丁复用 quickSelect，一次圈出该补的那批余数。余数相同时，仍按原始顺序分配。拖动滑块可以查看不同数组长度的实测中位数。",
      "The patch reuses quickSelect to find the top group, breaking ties in input order. Move the slider to inspect recorded medians for each array size.",
    ],
    test: [
      "20,023 组输入的返回值逐项相同，输入数组没有被改写。项目 284 项单元测试通过。计时输入按 1 至 13 循环，精度为两位小数。",
      "20,023 comparisons produced identical outputs without modifying the input arrays. All 284 unit tests passed. Timed inputs cycle from 1 to 13, with precision set to two decimal places.",
    ],
    scope: [
      "Windows、Node.js 24.22.3。每组预热 4 轮，交替运行两个版本，取随后 9 轮的中位数。只计 getPercentSeats，整张图还需要布局和渲染。纵轴为对数，横轴为八组离散样本。",
      "Windows and Node.js 24.22.3, four warmups and nine alternating batches per size. Only getPercentSeats is timed. Chart layout and rendering are additional work. The y-axis is logarithmic, with eight discrete sizes along x.",
    ],
    link: ["PR #22091", gh + "apache/echarts/pull/22091"],
    diff: gh + "uwu9039/echarts/commit/ced743685d8b5ef9cb852ee6a2d93fee35355b52",
    more: ["原始数据", "Timing data", "./pie.json"],
    icon: '<path fill="#a6b9e8" d="M1 1h1v12h13v1H1z"/><path fill="#ffc97a" d="M3 8h3v4H3z"/><path fill="#f68b91" d="M7 5h3v7H7z"/><path fill="#78e6c0" d="M11 2h3v10h-3z"/>',
  },
  pygments: {
    name: "Pygments",
    file: "pygments/lexers/configs.py",
    merged: gh + "pygments/pygments/commit/6c55a7a2f9d3c106c282eec2b7d298297933e3a5",
    tagline: ["TOML 续行", "TOML escapes"],
    question: ["换了行，空格还属于字符串吗？", "Which spaces belong to the string?"],
    lead: [
      "在 TOML 多行基本字符串里，行尾的单个反斜杠会折叠一段空白。打开补丁，观察换行符和下一行缩进的颜色。",
      "A single line-ending backslash trims a run of whitespace in a TOML multiline basic string. Switch on the patch and follow the colors across lines.",
    ],
    explain: [
      "原词法规则会漏掉缩进，还可能把反斜杠后的首个空格当成转义内容。新规则单独标出整段空白。两个反斜杠表示字面量，空白应保留在字符串内。",
      "The old rule misses indentation and can mark the first space as part of the escape. The patch labels the whole gap as whitespace. A doubled backslash is literal, so its following whitespace stays in the string.",
    ],
    test: [
      "补丁通过 6,613 项测试，另有 641 项跳过。另用 Python tomllib 对照 288 份合法样例，覆盖空格、制表符、空行、Unicode、LF 和 CRLF。",
      "6,613 tests passed, 641 skipped. A separate check against Python tomllib covered 288 valid inputs with spaces, tabs, blank lines, Unicode, LF and CRLF.",
    ],
    scope: [
      "每个点代表一个空格，箭头代表换行。这里观察的是语法高亮的词元分类。文字内容和 TOML 解析器都没有修改。",
      "Each dot is one space, and each arrow is a newline. The change is in syntax highlighting. The input text and the TOML parser are unchanged.",
    ],
    link: ["PR #3817", gh + "pygments/pygments/pull/3817"],
    diff: gh + "uwu9039/pygments/commit/e044e119e6edf6072d5c9e818281072660fba087",
    more: ["TOML 规范", "TOML spec", "https://toml.io/en/v1.1.0#string"],
    icon: '<path fill="#edcf85" d="M3 1h8v1h1v1h1v1h1v11H3z"/><path fill="#fff3cf" d="M4 2h6v3h3v9H4z"/><path fill="#d16a88" d="M5 5h4v2H5zM5 11h5v1H5z"/><path fill="#46889b" d="M5 8h7v2H5z"/>',
  },
};
