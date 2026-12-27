// Small, independent models of the reported cases. No project code runs in this page.
export const examples = {
  leaflet: { angle: 30, patch: 0 },
  fabric: { width: 200, height: 100, align: 1, patch: 0 },
  echarts: { sample: 7 },
  pygments: { spaces: 2, blanks: 1, doubled: 0, patch: 0 },
};

export const ranges = {
  angle: [0, 90], width: [102, 300], height: [100, 101], align: [0, 2],
  sample: [0, 7], spaces: [0, 6], blanks: [0, 3], doubled: [0, 1], patch: [0, 1],
};

export function decode(hash) {
  const [name, query] = hash.replace(/^#/, "").split("?");
  const id = Object.hasOwn(examples, name) ? name : "leaflet";
  const search = new URLSearchParams(query);
  const state = { ...examples[id] };
  for (const key of Object.keys(state)) {
    const value = search.get(key);
    if (value === null || !/^\d+$/.test(value)) continue;
    const [min, max] = ranges[key];
    state[key] = Math.max(min, Math.min(max, Number(value)));
  }
  return { id, state, lang: search.get("lang") === "en" ? "en" : "zh" };
}

export function encode({ id, state, lang }) {
  const params = new URLSearchParams();
  for (const key of Object.keys(examples[id])) {
    if (state[key] !== examples[id][key]) params.set(key, state[key]);
  }
  if (lang === "en") params.set("lang", "en");
  return "#" + id + (params.size ? "?" + params : "");
}

// The RotatedCRS fixture is a SimpleCRS rotated by θ. At z = 3, one unit is eight pixels.
export function mapView({ angle, patch }) {
  const radians = angle * Math.PI / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  function unproject([x, y]) {
    const u = (x - 200) / 8;
    const v = (200 - y) / 8;
    return { lng: u * cos + v * sin, lat: v * cos - u * sin };
  }
  const corners = [[0, 0], [400, 0], [400, 400], [0, 400]].map(unproject);
  const selected = patch ? corners : [corners[1], corners[3]];
  const north = Math.max(...selected.map(p => p.lat));
  const east = Math.max(...selected.map(p => p.lng));
  const coords = [
    [1, 1], [200, 30], [399, 1],
    [30, 200], [200, 200], [370, 200],
    [1, 399], [200, 370], [399, 399],
  ];
  const pins = coords.map(coord => {
    const p = unproject(coord);
    const missed = Math.abs(p.lat) > north + 1e-10 || Math.abs(p.lng) > east + 1e-10;
    return { ...p, missed };
  });
  return { corners, north, east, pins, missed: pins.filter(p => p.missed).length };
}

// 100 × 100 viewBox, 20 × 20 marker, x{Min,Mid,Max}YMid meet.
export function svgView({ width, height, align, patch }) {
  const scale = Math.min(width, height) / 100;
  const shift = (width - 100 * scale) * align / 2;
  const expected = shift + 10 * scale;
  const actual = (!patch && scale === 1 ? 0 : shift) + 10 * scale;
  return { scale, shift, expected, actual, delta: expected - actual };
}

// Only the illustrated input shape is modeled. Dots and arrows make whitespace countable.
export function stringView({ spaces, blanks, doubled, patch }) {
  const gap = " ".repeat(spaces) + "\n".repeat(blanks + 1) + "    ";
  const slash = doubled ? "\\\\" : "\\";
  const source = 'key = """one' + slash + gap + 'two"""';
  const whitespace = doubled ? 0 : patch ? gap.length : spaces ? 0 : 1;
  const escaped = !doubled && !patch && spaces ? 1 : 0;
  const tokens = [
    ["key = ", "key"], ['"""one', "string"], [slash, "escape"],
    ...[...gap].map((ch, i) => [ch, i < escaped ? "escape" : i < whitespace ? "space" : "string"]),
    ['two"""', "string"],
  ];
  return { gap, source, whitespace, expected: doubled ? 0 : gap.length, tokens };
}
