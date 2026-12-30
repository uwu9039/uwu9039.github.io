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
