import { decode, encode, examples, ranges } from "./models.js";
import { drawMap, drawSky } from "./pixels.js";
import { projects, shelfURL } from "./projects.js";
import * as views from "./views.js";

const $ = id => document.getElementById(id);
const ids = Object.keys(projects);
let route = decode(location.hash);
let data;
let flash;
let loading;
const t = (zh, en) => route.lang === "en" ? en : zh;
const text = (id, value) => { $(id).textContent = value; };
// Redraw on every input, but coalesce writes to browser history during a drag.
// Rapid replaceState calls can otherwise leave WebKit with a stale permalink.
let pendingURL;
let lastWrite = -Infinity;
function setURL(immediate = false) {
  clearTimeout(pendingURL);
  const hash = encode(route);
  if (hash === location.hash) return;
  const previous = location.hash;
  const write = () => {
    if (location.hash !== previous) return;
    history.replaceState(null, "", hash);
    lastWrite = performance.now();
  };
  if (immediate || performance.now() - lastWrite >= 420) write();
  else pendingURL = setTimeout(write, 420 - (performance.now() - lastWrite));
}
const link = (name, url) => `<a href="${url}">${name} ↗</a>`;
const icon = d => `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;

function range(key, name) {
  const [min, max] = ranges[key];
  return `<label class="range" for="${key}">${name}
    <input type="range" id="${key}" min="${min}" max="${max}" value="${route.state[key]}">
    <output for="${key}" id="${key}-out"></output>
  </label>`;
}

function checkbox(key, name) {
  const checked = route.state[key] === ranges[key][1];
  return `<label><input id="${key}" type="checkbox" ${checked ? "checked" : ""}>${name}</label>`;
}

function controls(id) {
  switch (id) {
    case "leaflet":
      return range("angle", t("旋转角度", "Rotation"));
    case "fabric":
      return range("width", t("画布宽度", "Width")) + `<div class="extra">
        <label>${t("对齐", "Align")}
          <select id="align">
          ${["xMin", "xMid", "xMax"].map((key, i) =>
            `<option value="${i}" ${i === route.state.align ? "selected" : ""}>${key}</option>`).join("")}
          </select>
        </label>
        ${checkbox("height", t("高度增加 1 px", "Add 1 px of height"))}
      </div>`;
    case "echarts":
      return range("sample", t("数组长度", "Array length"));
    case "pygments":
      return range("spaces", t("行尾空格", "Trailing spaces")) +
        range("blanks", t("额外空行", "Blank lines")) +
        checkbox("doubled", t("改成两个反斜杠", "Use two backslashes"));
  }
}

function renderValues() {
  const { id, state } = route;
  for (const button of $("switch").querySelectorAll("button")) {
    button.setAttribute("aria-pressed", String(+button.value === state.patch));
  }
  for (const el of $("controls").querySelectorAll('input[type="range"]')) {
    let value = state[el.id];
    if (el.id === "sample") value = data ? data.timings[value].n.toLocaleString("en-US") : "–";
    if (el.id === "angle") value += "°";
    if (el.id === "width") value += " px";
    text(el.id + "-out", value);
    el.setAttribute("aria-valuetext", value);
  }
  views[id](state, t, data);
}

// Loading a chart is optional. A missing recording must not disable the other three cases.
async function loadTimings() {
  const response = await fetch("./pie.json");
  if (!response.ok) throw new Error("Missing recording");
  const record = await response.json();
  if (!Array.isArray(record.timings) || record.timings.length !== ranges.sample[1] + 1 ||
      !record.timings.every(({ n, before, after }) =>
        [n, before, after].every(x => Number.isFinite(x) && x > 0))) {
    throw new Error("Invalid recording");
  }
  data = record;
}

async function display() {
  const { id, lang } = route;
  const project = projects[id];
  document.documentElement.lang = t("zh-CN", "en");
  document.body.dataset.case = id;
  text("title", t("开源实验室", "Open source lab"));
  text("subtitle", t("动手改一个参数，看看代码改动前后有什么不同。", "Move a slider and compare the results."));
  document.title = project.name + " · " + $("title").textContent + " · uwu9039";
  text("language", t("EN", "中文"));
  $("language").lang = t("en", "zh-CN");
  $("language").setAttribute("aria-label", t("Switch to English", "切换到中文"));
  $("projects").setAttribute("aria-label", t("实验项目", "Projects"));
  for (const key of ids) {
    const target = projects[key];
    let item = $("tab-" + key);
    if (!item) {
      item = $("projects").appendChild(document.createElement("a"));
      item.id = "tab-" + key;
    }
    item.href = encode({ id: key, lang, state: examples[key] });
    const name = target.name.replace("Apache ", '<span class="prefix">Apache </span>');
    item.innerHTML = `<svg class="icon" viewBox="0 0 16 16" aria-hidden="true" shape-rendering="crispEdges">${target.icon}</svg>
      <span><b>${name}</b><small>${t(...target.tagline)}</small></span>`;
    if (key === id) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
  }
  text("serial", `0${ids.indexOf(id) + 1} / 04   ·   ${project.name}`);
  text("question", t(...project.question));
  text("lead", t(...project.lead));
  text("explain", t(...project.explain));
  const [label, submission] = project.link;
  const patch = id === "fabric" ? t("修复分支", "Fork patch") : t("查看改动", "View patch");
  $("evidence").innerHTML = (project.merged
    ? link(label + t(" 已合并", " merged"), submission) + link(t("合并提交", "Merge commit"), project.merged)
    : link(label, submission) + link(patch, project.diff));
  $("shelf").href = shelfURL(project, route.lang);
  text("shelf-title", t("在像素小镇读代码", "Read in RepoTown"));
  text("shelf-file", project.file.split("/").pop());
  text("record-title", t("怎么验证的？", "How was it tested?"));
  $("proof").innerHTML = `<div><b>${t("本地测试", "Local tests")}</b>${t(...project.test)}</div>
    <div><b>${t("实验范围", "Scope")}</b>${t(...project.scope)}
    ${project.more ? link(t(...project.more), project.more[2]) : ""}</div>`;
  text("disclaimer", t("页面使用简化模型和本地测试记录。代码与演示有 AI 辅助，评审进度见 GitHub。",
    "Simplified models and local measurements. Code and demos were AI-assisted. See GitHub for review status."));
  text("source", t("实验源码 ↗", "Lab source ↗"));
  $("notice").hidden = true;
  $("reset").innerHTML = icon("M3 4v6h6 M3 10a9 9 0 1 1 1 7") + `<span>${t("重置", "Reset")}</span>`;
  $("share").innerHTML = icon("M9 15l6-6 M12 5l2-2a5 5 0 0 1 7 7l-4 4 M12 19l-2 2a5 5 0 0 1-7-7l4-4") +
    `<span>${t("复制链接", "Copy link")}</span>`;
  $("switch").innerHTML = id === "echarts" ? t("中位数 · 对数纵轴", "Medians · log scale") :
    `<div class="choice" role="group" aria-label="${t("算法版本", "Version")}">
      <button type="button" value="0">${t("原版", "Original")}</button>
      <button type="button" value="1">${t("补丁", "Patch")}</button>
    </div>`;
  $("controls").innerHTML = controls(id);
  if (id === "echarts" && !data) {
    $("sample").disabled = true;
    $("stage").innerHTML = `<p class="error">${t("加载计时记录中…", "Loading timings…")}</p>`;
    for (const key of ["legend", "measure", "value", "finding"]) text(key, "");
    try {
      loading ??= loadTimings();
      await loading;
    } catch {
      loading = null;
    }
    if (route.id !== id) return;
    $("sample").disabled = !data;
  }
  $("stage").innerHTML = id === "pygments" ? "" :
    (id === "leaflet" ? '<canvas id="island" aria-hidden="true"></canvas>' : "") +
    '<svg id="chart" viewBox="0 0 640 400" role="img"></svg>';
  if (id === "leaflet") drawMap($("island"));
  renderValues();
}

$("controls").addEventListener("input", event => {
  const el = event.target;
  if (!Object.hasOwn(route.state, el.id)) return;
  route.state[el.id] = el.type === "checkbox" ? ranges[el.id][+el.checked] : +el.value;
  renderValues();
  setURL();
});
$("controls").addEventListener("change", () => setURL(true));
$("projects").addEventListener("click", () => setURL(true));
$("switch").addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;
  route.state.patch = +button.value;
  renderValues();
  setURL();
});
$("language").addEventListener("click", () => {
  route.lang = t("en", "zh");
  setURL(true);
  display();
});
$("reset").addEventListener("click", () => {
  route.state = { ...examples[route.id] };
  setURL(true);
  display();
});
$("share").addEventListener("click", async () => {
  const url = new URL(encode(route), location.href).href;
  clearTimeout(flash);
  try {
    await navigator.clipboard.writeText(url);
    text("notice", t("已复制当前实验链接", "Link to this experiment copied"));
    flash = setTimeout(() => { $("notice").hidden = true; }, 2400);
  } catch {
    text("notice", url);
  }
  $("notice").hidden = false;
});
window.addEventListener("hashchange", () => {
  clearTimeout(pendingURL);
  route = decode(location.hash);
  display();
});
drawSky($("sky"));
display();
