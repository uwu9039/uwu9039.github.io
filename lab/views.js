import { svgView, stringView } from "./models.js";

const $ = id => document.getElementById(id);
const mint = "#7ee7c3", rose = "#ff9c9e", gold = "#ffdb87";
const label = (color, mark, name) => {
  const line = mark === "dash" || mark === "solid";
  return `<span><i aria-hidden="true" class="${line ? mark : ""}" style="color:${color}">${line ? "" : mark}</i>${name}</span>`;
};

function result(name, value, info, color) {
  $("measure").textContent = name;
  $("value").textContent = value;
  $("finding").textContent = info;
  $("value").parentNode.style.setProperty("--accent", color);
}

function showSVG(contents, alt) {
  const svg = $("chart");
  svg.setAttribute("aria-label", alt);
  svg.innerHTML = contents;
}

export function fabric({ width, height, align, patch }, t) {
  const { expected, actual, scale, shift, delta } = svgView({ width, height, align, patch });
  const unit = 1.34;
  const x = (640 - width * unit) / 2;
  const mode = ["xMin", "xMid", "xMax"][align] + "YMid meet";
  const color = delta ? rose : mint;
  const fmt = n => String(+n.toFixed(2));
  function row(y, native) {
    const left = native ? expected : actual;
    const text = native ? t("浏览器 SVG", "Native SVG") : t("导入结果", "Import model");
    const r = native ? mint : color;
    const block = `<rect x="0" y="0" width="20" height="20" fill="${r}"/>`;
    return `<g transform="translate(${x} ${y})">
      <text x="${106 - x}" y="-12" class="em">${text}</text>
      <text x="${534 - x}" text-anchor="end" y="-12">x = ${fmt(left)}</text>
      <g transform="scale(${unit})">
        <rect width="${width}" height="${height}" fill="#212951" stroke="#6479b1"/>
        <rect x="${shift}" width="${100 * scale}" height="${height}" stroke="${gold}" fill="#fbd7870d" stroke-dasharray="5 4"/>
        ${native
          ? `<svg id="native" width="${width}" height="${height}" viewBox="0 0 100 100" preserveAspectRatio="${mode}">${block}</svg>`
          : `<g id="imported" transform="translate(${left - 10 * scale} 0) scale(${scale})">${block}</g>`}
        <path d="M${expected} 0v${height}" stroke="#ecedff" stroke-dasharray="2 3" stroke-width="1.2"/>
        ${!native && delta > 3 ? `<path d="M${left} ${29*scale}v7 M${left} ${32*scale}h${delta} M${expected} ${29*scale}v7" stroke="${rose}" stroke-width="1.5"/>` : ""}
      </g>
    </g>`;
  }
  showSVG(row(48, true) + row(245, false),
    t(`方块中心应在 ${fmt(expected)}，导入后在 ${fmt(actual)}`, `Center x expected ${fmt(expected)}, got ${fmt(actual)}`));
  $("legend").innerHTML = label(gold, "dash", "viewBox") + label("#ecedff", "┊", t("目标中心线", "Target center")) +
    label(color, "■", t("导入方块", "Imported square"));
  result(t("横向偏差", "Horizontal offset"), fmt(delta) + " px",
    `${width} × ${height}  ·  ${mode}  ·  ${t("缩放", "Scale")} ${fmt(scale)}×`, color);
}

export function echarts({ sample }, t, data) {
  if (!data) {
    const info = t("计时记录加载失败。可直接查看下方的 JSON 文件。", "Could not load timings. Check the linked JSON file.");
    $("stage").innerHTML = `<p class="error">${info}</p>`;
    $("legend").textContent = "";
    result(t("计时记录", "Timings"), "—", info, rose);
    return;
  }
  const { timings } = data;
  const { n, before, after } = timings[sample];
  const x = i => 96 + 72 * i;
  const y = ms => 338 - 50 * (Math.log10(ms) + 4);
  const rows = [-4, -3, -2, -1, 0, 1, 2];
  const tick = n => n >= 1000 ? n / 1000 + "k" : n;
  const fmt = ms => ms.toFixed(ms < .01 ? 6 : ms < 1 ? 4 : 3);
  const plot = (key, color, square) => {
    const coords = timings.map((item, i) => [x(i), y(item[key])]);
    return `<polyline points="${coords.map(p => p.join(",")).join(" ")}" fill="none" stroke="${color}" stroke-width="3.5"/>
      ${coords.map(([cx, cy], i) => {
        const r = i === sample ? 7 : 4.5;
        return `<g transform="translate(${cx} ${cy})" fill="${color}" stroke="#10132a" stroke-width="2">
          ${square ? `<rect x="${-r}" y="${-r}" width="${2*r}" height="${2*r}"/>` : `<circle r="${r}"/>`}
        </g>`;
      }).join("")}`;
  };
  const info = t(`原版 ${fmt(before)} ms，补丁 ${fmt(after)} ms。`,
    `Original ${fmt(before)} ms · Patch ${fmt(after)} ms`);
  showSVG(`<text x="20" y="25" class="em">ms</text>
    <rect x="${x(sample)-26}" y="22" width="52" height="335" rx="5" fill="#39426766"/>
    ${rows.map(pow => `<path d="M94 ${y(10**pow)}h506" stroke="#303c61"/>
      <text x="86" y="${y(10**pow)+6}" text-anchor="end">${10**pow < 1 ? (10**pow).toFixed(-pow) : 10**pow}</text>`).join("")}
    ${timings.map(({ n }, i) => `<text x="${x(i)}" y="370" text-anchor="middle" class="${i===sample ? "em" : ""}">${tick(n)}</text>`).join("")}
    <path d="M${x(sample)} 24V338" stroke="${gold}" stroke-dasharray="4 4"/>
    ${plot("before", rose, true)}${plot("after", mint, false)}`, `n = ${n}. ${info}`);
  $("legend").innerHTML = label(rose, "■", t("原版", "Original")) + label(mint, "●", t("补丁", "Patch")) +
    label(gold, "┊", t("选中样本", "Selected"));
  result(t("函数耗时比 · 原版 ÷ 补丁", "Time ratio · Original ÷ patch"),
    (before / after).toFixed(2) + "×", info, mint);
}

export function pygments(state, t) {
  const { whitespace, expected, tokens } = stringView(state);
  const list = document.createElement("ol");
  list.className = "lines";
  let line = list.appendChild(document.createElement("li"));
  for (const [value, kind] of tokens) {
    const token = line.appendChild(document.createElement("span"));
    token.className = kind;
    token.textContent = value === " " ? "·" : value === "\n" ? "↵" : value;
    if (value === "\n") line = list.appendChild(document.createElement("li"));
  }
  $("stage").innerHTML = '<div class="editor"><div class="filename">example.toml</div></div>';
  $("stage").firstElementChild.append(list);
  $("legend").innerHTML = label(gold, "A", "String") + label(rose, "\\", "Escape") + label(mint, "·", "Whitespace");
  result(t("标为 Whitespace 的字符 / 应标数量", "Whitespace characters · marked / expected"),
    `${whitespace} / ${expected}`, state.doubled
      ? t("此时空白属于字符串，不触发续行。", "Two backslashes leave the gap inside the string.")
      : t("· 表示空格，↵ 表示换行。末行固定缩进四格。", "· is a space, ↵ is a newline. The last line has four spaces."),
    whitespace === expected ? mint : rose);
}
