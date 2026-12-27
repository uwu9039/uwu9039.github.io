// Original pixel scenery. Integer coordinates keep the coastline and roofs sharp.
function brush(canvas, width, height) {
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  let seed = 9039;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  function box(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), w, h);
  }
  function stamp(x, y, rows, palette) {
    rows.forEach((row, j) => [...row].forEach((char, i) => {
      if (palette[char]) box(x + i, y + j, 1, 1, palette[char]);
    }));
  }
  return { box, stamp, random, ctx };
}

const pine = [
  "...o...", "...a...", "..abx..", ".aabbx.",
  "..bcx..", ".abbcx.", "abbcccx", ".oxxxo.", "...o...",
];
const roof = [
  ".....oo......", "....oaco..oo.", "...oaabco.co.", "..oaaabbcoco.",
  ".oaaabbbccco.", "oaaabbbccccco", ".ooooooooooo.", "..efffffffo..",
  "..efhffggfo..", "..efhffggfo..", "..efhffddfo..", ".ooooooooooo.",
];

export function drawMap(canvas) {
  const { random, box, stamp } = brush(canvas, 240, 150);
  const wave = Math.sin;
  function field(x, y) {
    const coast = 65 - Math.hypot((x - 120) * .6, (y - 75) * .86)
      + 5 * wave(x / 9) + 5 * wave(y / 6 + x / 20) + 3 * wave(x / 4 - y / 8);
    const river = Math.abs(x - 123 - 14 * wave(y / 14) + 3 * wave(y / 6)) - 5;
    return Math.min(coast, river);
  }
  for (let y = 0; y < 150; y++) {
    for (let x = 0; x < 240; x++) {
      const d = field(x, y);
      const shade = wave((x + y) / 5) + wave(x / 9 - y / 12) + wave(y / 4);
      const color = d < -9 ? "#163a60" : d < -5 ? "#19476c" : d < -2 ? "#205779" :
        d < 0 ? "#3c8691" : d < 1 ? "#90cabc" : d < 2.2 ? "#c5b482" :
        d < 4 ? "#688f71" : shade > 1.4 ? "#478571" : shade < -1.4 ? "#28685e" : "#357868";
      box(x, y, 1, 1, color);
      if (d < -1 && random() < .024) box(x, y, random() > .5 ? 3 : 1, 1, "#4b98ae88");
      if (d > 4 && random() < .095) box(x, y, 1, 1, random() > .5 ? "#75a86d" : "#276655");
    }
  }
  // Two towns connected by a wooden bridge.
  const roadY = x => 77 + 4 * wave((x - 117) / 13);
  for (let x = 48; x <= 191; x++) {
    const y = roadY(x);
    if (field(x, y) < 2) continue;
    box(x, y - 1, 1, 4, "#846c50");
    box(x, y - 2, 1, 4, random() > .25 ? "#d1af74" : "#bd995d");
  }
  for (let x = 103; x < 125; x++) {
    box(x, 74, 1, 9, "#3d3140");
    box(x, 75, 1, 6, x % 3 ? "#be7950" : "#8f5946");
    box(x, 75, 1, 1, "#f7c37d");
    if (x % 5 === 0) for (const y of [73, 80]) {
      box(x, y, 2, 4, "#4b3a41");
      box(x, y, 2, 1, "#e4aa68");
    }
  }
  const villages = [[48, 68], [65, 59], [76, 72], [54, 88], [148, 64], [161, 55], [175, 68], [153, 86]];
  const trees = [];
  for (let i = 0; i < 460; i++) {
    const x = Math.floor(random() * 240), y = Math.floor(random() * 150);
    if (field(x, y) < 5 || Math.abs(roadY(x) - y) < 9 ||
        villages.some(([a, b]) => Math.abs(a + 6 - x) < 10 && Math.abs(b + 6 - y) < 10)) continue;
    trees.push({ x, y });
  }
  for (const { x, y } of trees.sort((a, b) => a.y - b.y)) {
    box(x - 3, y + 2, 7, 2, "#143d41");
    stamp(x - 3, y - 5, pine, random() > .4
      ? { o: "#163242", a: "#9cc469", b: "#4b9764", c: "#216452", x: "#143947" }
      : { o: "#13233a", a: "#62bc98", b: "#308675", c: "#19595c", x: "#123941" });
  }
  for (const [x, y] of villages) {
    box(x, y + 10, 14, 3, "#183c48");
    stamp(x, y, roof, { o: "#232741", a: "#ff9668", b: "#bf5861", c: "#853c5f",
      d: "#8a634f", e: "#b98665", f: "#f8d097", g: "#fff796", h: "#553846" });
  }
}

export function drawSky(canvas) {
  const { box, stamp, random, ctx } = brush(canvas, 640, 104);
  const sky = ctx.createLinearGradient(0, 0, 0, 104);
  sky.addColorStop(0, "#12122e");
  sky.addColorStop(.56, "#282761");
  sky.addColorStop(1, "#6b4381");
  box(0, 0, 640, 104, sky);
  for (let i = 0; i < 155; i++) {
    const x = random() * 640, y = random() * 90;
    box(x, y, 1, 1, random() > .4 ? "#aebaf994" : "#f3d8ab");
    if (i % 14 === 0) {
      box(x - 1, y, 3, 1, "#f0a8bc");
      box(x, y - 2, 1, 5, "#f8e5ad");
      box(x, y, 1, 1, "#fff");
    }
  }
  // Crescent moon above the observatory.
  for (let y = -14; y <= 14; y++) for (let x = -14; x <= 14; x++) {
    if (x*x + y*y < 14*14 && (x-6)**2 + (y+5)**2 > 13**2) box(458+x, 42+y, 1, 1, "#ffda87");
  }
  for (let i = 0; i < 24; i++) {
    const x = random()*640, y = 49 + random()*34;
    for (let j = 0; j < 4; j++) box(x + j*6, y - j%3*2, 7 + Math.floor(random()*15), 2, "#b085c929");
  }
  ["#4e4285","#383571","#242550","#12152f"].forEach((color, i) => {
    let y = 72 + i * 6;
    for (let x=0; x<640; x++) {
      const goal = 71 + i*7 + 7*Math.sin(x/(18+i*8)+i*5) + 4*Math.sin(x/9+i) + 3*Math.cos(x/4+i);
      y += Math.sign(goal-y) * (random()>.12 ? 1 : 0);
      box(x,y,1,104-Math.floor(y),color);
    }
  });
  for (let i = 0; i < 66; i++) {
    const x = Math.floor(random()*640);
    stamp(x, 84 + Math.floor(6*Math.sin(x/21)), pine,
      {o:"#12152f",a:"#191b40",b:"#191b40",c:"#16183a",x:"#12152f"});
  }
  // Dome, slit and a brass telescope.
  box(491,59,26,26,"#161738");
  box(493,60,20,23,"#424476");
  for (let y=-13; y<=0; y++) for (let x=-13; x<=13; x++) {
    if (x*x+y*y<=169) box(504+x, 58+y,1,1, x<-7?"#a8b8ea":x<-2?"#8186c6":x<3?"#292955":"#51599d");
  }
  box(489,58,30,2,"#161738");
  box(490,60,28,1,"#d49e9a");
  for (let i=0;i<3;i++) {
    box(495+i*6,65,4,7,"#161738");box(496+i*6,66,2,4,"#ffcb78");
  }
  for (let i=0;i<9;i++) {
    box(501-i*2,49-i,3,5,"#291e45");
    box(501-i*2,49-i,3,2,i%4===0?"#ffe6a7":"#e29259");
  }
  box(483,39,3,7,"#f3b368");
  for (let x=461;x<558;x++) {
    const y= Math.floor(77 + ((x-503)**2)/200 + Math.sin(x/3)*1.3);
    box(x,y,1,104-y,"#12152f");
    box(x,y,1,1,"#555389");
  }
}
