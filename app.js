const canvas = document.querySelector("#art-canvas");
const ctx = canvas.getContext("2d");
const grid = document.querySelector("#collection-grid");
const sceneTitle = document.querySelector("#studio-title");
const sceneDescription = document.querySelector("#scene-description");
const sceneCount = document.querySelector("#scene-count");
const sceneIndex = document.querySelector("#scene-index");
const paletteSelect = document.querySelector("#palette-select");
const trailButton = document.querySelector("#trail-button");
const pauseButton = document.querySelector("#pause-button");
const randomButton = document.querySelector("#random-button");
const uploadButton = document.querySelector("#upload-button");
const imageInput = document.querySelector("#image-input");
const studioStatus = document.querySelector("#studio-status");
const canvasWrap = document.querySelector(".canvas-wrap");

const scenes = [
  { id: "eyes", title: "A pair of curious eyes", description: "A little light follows wherever you look.", category: "ASCII eyes", symbol: "◉" },
  { id: "rose", title: "Rose, unfolding", description: "Petal by petal, a small bloom finds its shape.", category: "3D rose study", symbol: "✿" },
  { id: "heart", title: "A heart in orbit", description: "A tiny pulse with room to glow.", category: "Heart in motion", symbol: "♡" },
  { id: "birthday", title: "Make a wish", description: "A birthday sky, made of color and confetti.", category: "Birthday celebration", symbol: "✦" },
  { id: "neon-eye", title: "Color in the iris", description: "An abstract eye study lit from within.", category: "Color-eye experiment", symbol: "◎" },
  { id: "ascii-wave", title: "Letters in a wave", description: "A bright little current made from characters.", category: "Colorful ASCII", symbol: "Aa" },
  { id: "couple", title: "A rose between us", description: "Two simple silhouettes, one shared moment.", category: "Couple & rose", symbol: "❀" },
  { id: "butterfly", title: "Glitter in flight", description: "A butterfly drawn in the browser, never traced.", category: "Butterfly animation", symbol: "✧" },
  { id: "portrait", title: "Portrait to characters", description: "Turn an image you choose into a live ASCII sketch.", category: "Portrait ASCII tool", symbol: "▧", upload: true },
  { id: "globe", title: "A little love, around the world", description: "A glowing globe with tiny hearts in orbit.", category: "Love globe", symbol: "◎" },
  { id: "love-heart", title: "A note from the heart", description: "A hand-made little heart, with a message inside.", category: "Love-you heart", symbol: "♥" },
  { id: "photo-ascii", title: "Pixels into poetry", description: "Explore a photo as a field of characters.", category: "Photo-to-ASCII tool", symbol: "▦", upload: true },
];

const palettes = {
  saffron: { primary: "#e7ae75", light: "#f1d2a4", deep: "#a76565", body: "#f2e3c8", glow: "rgba(231, 174, 117, .34)", dust: "#f4d8aa", leaf: "#8da68b" },
  orchid: { primary: "#be9be6", light: "#ebd2f0", deep: "#7f6eb7", body: "#eee0ee", glow: "rgba(190, 155, 230, .36)", dust: "#e4ccff", leaf: "#86a594" },
  lagoon: { primary: "#86c3b4", light: "#d0e8be", deep: "#4e8790", body: "#e3e9d5", glow: "rgba(134, 195, 180, .34)", dust: "#d0f0df", leaf: "#a6bd8e" },
};

const state = {
  scene: scenes[0],
  palette: palettes.saffron,
  playing: !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  trail: true,
  elapsed: 0,
  lastFrame: 0,
  pointer: { x: 0, y: 0, active: false },
  sparkles: [],
  uploadedImage: null,
  portraitData: null,
};

const dust = Array.from({ length: 52 }, (_, index) => ({
  x: ((index * 127.1) % 997) / 997,
  y: ((index * 311.7) % 991) / 991,
  radius: 0.5 + ((index * 13) % 10) / 10,
  phase: index * 1.7,
}));

function createSceneCards() {
  for (const [index, scene] of scenes.entries()) {
    const card = document.createElement("button");
    card.className = "scene-card";
    card.type = "button";
    card.setAttribute("aria-current", String(scene.id === state.scene.id));
    card.setAttribute("aria-label", `Show ${scene.title}`);

    const symbol = document.createElement("span");
    symbol.className = "card-symbol";
    symbol.setAttribute("aria-hidden", "true");
    symbol.textContent = scene.symbol;

    const number = document.createElement("span");
    number.className = "card-index";
    number.textContent = String(index + 1).padStart(2, "0");

    const copy = document.createElement("span");
    copy.className = "card-copy";
    const title = document.createElement("span");
    title.className = "card-title";
    title.textContent = scene.title;
    const category = document.createElement("span");
    category.className = "card-category";
    category.textContent = scene.category;
    copy.append(title, category);
    card.append(symbol, number, copy);
    card.addEventListener("click", () => selectScene(scene));
    grid.append(card);
  }
}

function selectScene(scene) {
  state.scene = scene;
  state.sparkles = [];
  sceneTitle.textContent = scene.title;
  sceneDescription.textContent = scene.description;
  const index = scenes.indexOf(scene) + 1;
  sceneCount.textContent = `STUDY ${String(index).padStart(2, "0")} / ${String(scenes.length).padStart(2, "0")}`;
  sceneIndex.textContent = String(index).padStart(2, "0");
  uploadButton.hidden = !scene.upload;
  studioStatus.textContent = scene.upload
    ? "Your image stays on this device; it is never sent to a server."
    : "";

  for (const [cardIndex, card] of [...grid.children].entries()) {
    card.setAttribute("aria-current", String(cardIndex === index - 1));
  }
}

function resizeCanvas() {
  const bounds = canvasWrap.getBoundingClientRect();
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(1, Math.round(bounds.width * ratio));
  canvas.height = Math.max(1, Math.round(bounds.height * ratio));
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function drawDust(width, height, time) {
  ctx.save();
  for (const speck of dust) {
    const drift = Math.sin(time * 0.0002 + speck.phase) * 8;
    const alpha = 0.17 + (Math.sin(time * 0.001 + speck.phase) + 1) * 0.19;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = state.palette.dust;
    ctx.beginPath();
    ctx.arc(speck.x * width + drift, speck.y * height, speck.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawGlow(x, y, radius = 130) {
  const glow = ctx.createRadialGradient(x, y, 3, x, y, radius);
  glow.addColorStop(0, state.palette.glow);
  glow.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawEye(x, y, scale, time, colorEye = false) {
  const blink = Math.max(0.08, Math.abs(Math.sin(time * 0.00042 + 0.6)) > 0.985 ? 0.08 : 0.82 + Math.sin(time * 0.002) * 0.12);
  const gaze = state.pointer.active ? (state.pointer.x / canvas.clientWidth - 0.5) * 9 : Math.sin(time * 0.0007) * 3;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.scale(1, blink);

  ctx.fillStyle = "rgba(12, 15, 14, .78)";
  ctx.strokeStyle = state.palette.light;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-68, 0);
  ctx.quadraticCurveTo(0, -42, 68, 0);
  ctx.quadraticCurveTo(0, 45, -68, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const iris = colorEye ? 20 : 16;
  const irisGradient = ctx.createRadialGradient(gaze - 3, -2, 1, gaze, 0, iris);
  irisGradient.addColorStop(0, state.palette.light);
  irisGradient.addColorStop(0.48, state.palette.primary);
  irisGradient.addColorStop(1, state.palette.deep);
  ctx.fillStyle = irisGradient;
  ctx.beginPath();
  ctx.arc(gaze, 0, iris, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#11120f";
  ctx.beginPath();
  ctx.ellipse(gaze, 0, 6, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff5db";
  ctx.beginPath();
  ctx.arc(gaze - 5, -6, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = state.palette.primary;
  ctx.lineWidth = 1.3;
  for (let index = -2; index <= 2; index += 1) {
    const lashX = index * 18;
    ctx.beginPath();
    ctx.moveTo(lashX, -24 + Math.abs(index) * 2);
    ctx.lineTo(lashX + index * 2, -33 + Math.abs(index) * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawEyes(width, height, time, neon = false) {
  const centerX = width * 0.5;
  const centerY = height * 0.49 + Math.sin(time * 0.001) * 5;
  drawGlow(centerX, centerY, 150);
  const scale = Math.min(width / 650, height / 380, 1.2);
  drawEye(centerX - 79 * scale, centerY, scale, time, neon);
  drawEye(centerX + 79 * scale, centerY, scale, time + 2.5, neon);
  if (neon) {
    ctx.globalAlpha = 0.45;
    ctx.strokeStyle = state.palette.primary;
    ctx.setLineDash([2, 7]);
    ctx.beginPath();
    ctx.arc(centerX, centerY, 126 + Math.sin(time * 0.002) * 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }
}

function drawWing(side, upper, flap, time) {
  ctx.save();
  ctx.translate(side * 4, upper ? -5 : 4);
  ctx.scale(1, flap);
  const gradient = ctx.createLinearGradient(0, -42, side * 91, upper ? -37 : 39);
  gradient.addColorStop(0, state.palette.light);
  gradient.addColorStop(0.48, state.palette.primary);
  gradient.addColorStop(1, state.palette.deep);
  ctx.fillStyle = gradient;
  ctx.strokeStyle = "rgba(255, 244, 218, .56)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  if (upper) {
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(side * 20, -34, side * 51, -78, side * 82, -57);
    ctx.bezierCurveTo(side * 101, -43, side * 78, -10, side * 17, 7);
  } else {
    ctx.moveTo(side * 7, 1);
    ctx.bezierCurveTo(side * 42, 0, side * 77, 11, side * 72, 36);
    ctx.bezierCurveTo(side * 67, 60, side * 32, 50, side * 11, 13);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.globalAlpha = 0.58;
  ctx.strokeStyle = state.palette.light;
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(side * 5, 4);
  ctx.quadraticCurveTo(side * 34, upper ? -8 : 13, side * 67, upper ? -45 : 34);
  ctx.stroke();
  ctx.globalAlpha = 1;
  const spots = upper ? [[54, -53], [72, -41], [42, -37]] : [[51, 34], [62, 25], [38, 24]];
  ctx.fillStyle = state.palette.light;
  for (const [x, y] of spots) {
    ctx.beginPath();
    ctx.arc(side * x, y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawButterfly(width, height, time) {
  const x = width * 0.5 + Math.sin(time * 0.00036) * width * 0.2;
  const y = height * 0.49 + Math.sin(time * 0.00056 + 1.2) * height * 0.2;
  const flap = 0.24 + (Math.sin(time * 0.008) + 1) * 0.31;
  const pointerX = state.pointer.active ? (state.pointer.x - width / 2) * 0.08 : 0;
  ctx.save();
  ctx.translate(x + pointerX, y + Math.sin(time * 0.0013) * 6);
  ctx.rotate(Math.sin(time * 0.0007) * 0.06);
  drawGlow(0, 0, 124);
  drawWing(-1, true, flap, time);
  drawWing(1, true, flap, time);
  drawWing(-1, false, 0.35 + flap * 0.65, time);
  drawWing(1, false, 0.35 + flap * 0.65, time);
  ctx.fillStyle = state.palette.body;
  ctx.beginPath();
  ctx.ellipse(0, 3, 3, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = state.palette.body;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-1, -12);
  ctx.quadraticCurveTo(-8, -27, -15, -29);
  ctx.moveTo(1, -12);
  ctx.quadraticCurveTo(8, -27, 15, -29);
  ctx.stroke();
  ctx.restore();

  if (state.trail) {
    ctx.save();
    ctx.globalAlpha = 0.19;
    ctx.strokeStyle = state.palette.light;
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 8]);
    ctx.beginPath();
    ctx.moveTo(width * 0.15, height * 0.78);
    ctx.bezierCurveTo(width * 0.39, height * 0.97, width * 0.6, height * 0.14, width * 0.84, height * 0.34);
    ctx.stroke();
    ctx.restore();
  }
}

function drawRose(width, height, time) {
  const cx = width * 0.5;
  const cy = height * 0.43;
  const bloom = 0.92 + Math.sin(time * 0.0012) * 0.06;
  drawGlow(cx, cy, 142);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(bloom, bloom);
  for (let layer = 3; layer >= 0; layer -= 1) {
    const count = 6 + layer * 2;
    const radius = 9 + layer * 11;
    for (let index = 0; index < count; index += 1) {
      const angle = (Math.PI * 2 * index) / count + layer * 0.28 + time * 0.00006;
      ctx.save();
      ctx.rotate(angle);
      ctx.translate(0, -radius);
      ctx.scale(0.78 + layer * 0.1, 1.25 - layer * 0.07);
      const petal = ctx.createRadialGradient(-5, -13, 2, 0, 0, 28);
      petal.addColorStop(0, state.palette.light);
      petal.addColorStop(0.55, state.palette.primary);
      petal.addColorStop(1, state.palette.deep);
      ctx.fillStyle = petal;
      ctx.beginPath();
      ctx.ellipse(0, 0, 11 + layer, 19 + layer * 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.fillStyle = state.palette.deep;
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const stemTop = cy + 28;
  const stemBottom = height * 0.9;
  ctx.strokeStyle = state.palette.leaf;
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx, stemTop);
  ctx.bezierCurveTo(cx - 12, stemTop + 35, cx + 15, stemBottom - 34, cx, stemBottom);
  ctx.stroke();
  for (const direction of [-1, 1]) {
    ctx.save();
    ctx.translate(cx + direction * 3, stemTop + 48 + (direction + 1) * 18);
    ctx.rotate(direction * 0.57);
    ctx.fillStyle = state.palette.leaf;
    ctx.beginPath();
    ctx.ellipse(direction * 15, 0, 21, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function heartPath(size) {
  ctx.beginPath();
  ctx.moveTo(0, size * 0.34);
  ctx.bezierCurveTo(-size * 0.12, size * 0.2, -size * 0.52, -size * 0.04, -size * 0.43, -size * 0.29);
  ctx.bezierCurveTo(-size * 0.36, -size * 0.5, -size * 0.08, -size * 0.47, 0, -size * 0.25);
  ctx.bezierCurveTo(size * 0.08, -size * 0.47, size * 0.36, -size * 0.5, size * 0.43, -size * 0.29);
  ctx.bezierCurveTo(size * 0.52, -size * 0.04, size * 0.12, size * 0.2, 0, size * 0.34);
  ctx.closePath();
}

function drawHeart(width, height, time, message = "") {
  const x = width * 0.5;
  const y = height * 0.49;
  const pulse = 1 + Math.sin(time * 0.003) * 0.045;
  drawGlow(x, y, 145);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pulse, pulse);
  const gradient = ctx.createLinearGradient(-65, -70, 62, 76);
  gradient.addColorStop(0, state.palette.light);
  gradient.addColorStop(0.45, state.palette.primary);
  gradient.addColorStop(1, state.palette.deep);
  ctx.fillStyle = gradient;
  heartPath(155);
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 245, 222, .45)";
  ctx.lineWidth = 1;
  ctx.stroke();
  if (message) {
    ctx.fillStyle = "#fff4dd";
    ctx.font = "600 13px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(message, 0, 3);
  } else {
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = "#fff3dd";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-18, -35);
    ctx.quadraticCurveTo(-37, -15, -19, 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBirthday(width, height, time) {
  drawGlow(width * 0.5, height * 0.47, 190);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = state.palette.light;
  ctx.font = `italic ${Math.min(42, width * 0.09)}px Georgia, serif`;
  ctx.fillText("Make a wish", width * 0.5, height * 0.49);
  ctx.fillStyle = "rgba(241, 238, 231, .7)";
  ctx.font = "9px monospace";
  ctx.letterSpacing = "3px";
  ctx.fillText("HAPPY BIRTHDAY", width * 0.5, height * 0.61);
  ctx.letterSpacing = "0px";
  const colors = [state.palette.primary, state.palette.light, state.palette.deep, state.palette.leaf];
  for (let index = 0; index < 45; index += 1) {
    const x = ((index * 79.3 + Math.sin(time * 0.001 + index) * 14) % width + width) % width;
    const phase = (time * 0.00015 + index * 0.37) % 1;
    const y = phase * height;
    ctx.globalAlpha = 0.35 + Math.sin(time * 0.001 + index) * 0.2;
    ctx.fillStyle = colors[index % colors.length];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(time * 0.001 + index);
    ctx.fillRect(-2, -4, 4, 8);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function drawAsciiWave(width, height, time) {
  const chars = " .,:;i1tfLCG08@";
  const cellW = Math.max(9, Math.min(13, width / 60));
  const cellH = cellW * 1.45;
  ctx.font = `${cellW}px monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let y = 0; y < height; y += cellH) {
    for (let x = 0; x < width; x += cellW) {
      const wave = Math.sin(x * 0.025 + time * 0.002) + Math.cos(y * 0.033 - time * 0.0015);
      const glow = Math.max(0, 1 - Math.abs(wave) * 0.45);
      const charIndex = Math.min(chars.length - 1, Math.max(0, Math.floor(glow * (chars.length - 1))));
      ctx.globalAlpha = 0.2 + glow * 0.75;
      ctx.fillStyle = glow > 0.68 ? state.palette.light : state.palette.primary;
      ctx.fillText(chars[charIndex], x, y);
    }
  }
  ctx.globalAlpha = 1;
}

function drawCouple(width, height, time) {
  const cx = width * 0.5;
  const cy = height * 0.51;
  drawGlow(cx, cy, 150);
  const sway = Math.sin(time * 0.0012) * 5;
  for (const side of [-1, 1]) {
    const x = cx + side * 56 + (side < 0 ? -sway : sway);
    const headY = cy - 50;
    ctx.fillStyle = side < 0 ? state.palette.primary : state.palette.deep;
    ctx.beginPath();
    ctx.arc(x, headY, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 31, cy + 72);
    ctx.quadraticCurveTo(x - 37, cy - 12, x, cy - 11);
    ctx.quadraticCurveTo(x + 37, cy - 12, x + 31, cy + 72);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = state.palette.leaf;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 24);
  ctx.lineTo(cx, cy - 7);
  ctx.stroke();
  ctx.fillStyle = state.palette.primary;
  for (let index = 0; index < 7; index += 1) {
    const angle = (Math.PI * 2 * index) / 7;
    ctx.beginPath();
    ctx.ellipse(cx + Math.cos(angle) * 8, cy - 10 + Math.sin(angle) * 8, 5, 8, angle, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = state.palette.light;
  ctx.beginPath();
  ctx.arc(cx, cy - 10, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawGlobe(width, height, time) {
  const cx = width * 0.5;
  const cy = height * 0.5;
  const radius = Math.min(width, height) * 0.25;
  drawGlow(cx, cy, radius * 1.7);
  const gradient = ctx.createRadialGradient(cx - radius * 0.35, cy - radius * 0.4, 2, cx, cy, radius);
  gradient.addColorStop(0, state.palette.light);
  gradient.addColorStop(0.35, state.palette.primary);
  gradient.addColorStop(1, state.palette.deep);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.globalAlpha = 0.42;
  ctx.strokeStyle = "#f5efdf";
  ctx.lineWidth = 1;
  for (let index = -2; index <= 2; index += 1) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, radius * (0.24 + Math.abs(index) * 0.18), radius, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let index = -1; index <= 1; index += 1) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, radius, radius * (0.35 + Math.abs(index) * 0.2), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  for (let index = 0; index < 3; index += 1) {
    const angle = time * 0.00045 + index * (Math.PI * 2 / 3);
    const x = cx + Math.cos(angle) * radius * 1.34;
    const y = cy + Math.sin(angle) * radius * 0.42;
    ctx.fillStyle = index % 2 ? state.palette.light : "#f2d2d0";
    ctx.font = "17px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("♥", x, y);
  }
}

function preparePortrait(image) {
  const cols = 72;
  const rows = 46;
  const sample = document.createElement("canvas");
  sample.width = cols;
  sample.height = rows;
  const sampleCtx = sample.getContext("2d", { willReadFrequently: true });
  const scale = Math.min(cols / image.width, rows / image.height);
  const drawW = image.width * scale;
  const drawH = image.height * scale;
  sampleCtx.fillStyle = "#151713";
  sampleCtx.fillRect(0, 0, cols, rows);
  sampleCtx.drawImage(image, (cols - drawW) / 2, (rows - drawH) / 2, drawW, drawH);
  const pixels = sampleCtx.getImageData(0, 0, cols, rows).data;
  const brightness = new Float32Array(cols * rows);
  for (let index = 0; index < brightness.length; index += 1) {
    const offset = index * 4;
    brightness[index] = (pixels[offset] * 0.299 + pixels[offset + 1] * 0.587 + pixels[offset + 2] * 0.114) / 255;
  }
  return { cols, rows, brightness };
}

function drawPortrait(width, height) {
  const cx = width * 0.5;
  const cy = height * 0.48;
  if (!state.uploadedImage) {
    drawGlow(cx, cy, 130);
    ctx.strokeStyle = state.palette.primary;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.roundRect(cx - 86, cy - 83, 172, 166, 12);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = state.palette.light;
    ctx.textAlign = "center";
    ctx.font = "34px Georgia, serif";
    ctx.fillText("▧", cx, cy - 4);
    ctx.fillStyle = "rgba(241, 238, 231, .75)";
    ctx.font = "10px sans-serif";
    ctx.fillText("CHOOSE YOUR OWN IMAGE", cx, cy + 28);
    return;
  }

  if (!state.portraitData) return;
  const { cols, rows, brightness: samples } = state.portraitData;
  const cellW = Math.min(11, width * 0.72 / cols);
  const cellH = cellW * 1.4;
  const glyphs = " .:-=+*#%@";
  const left = (width - cols * cellW) / 2;
  const top = (height - rows * cellH) / 2;
  ctx.font = `${cellW}px monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const brightness = samples[row * cols + col];
      const glyph = glyphs[Math.floor(brightness * (glyphs.length - 1))];
      if (glyph !== " ") {
        ctx.globalAlpha = 0.42 + brightness * 0.58;
        ctx.fillStyle = brightness > 0.72 ? state.palette.light : state.palette.primary;
        ctx.fillText(glyph, left + col * cellW, top + row * cellH);
      }
    }
  }
  ctx.globalAlpha = 1;
}

function drawSparkles(delta) {
  state.sparkles = state.sparkles.filter((sparkle) => sparkle.life > 0);
  for (const sparkle of state.sparkles) {
    sparkle.x += sparkle.vx * delta * 0.06;
    sparkle.y += sparkle.vy * delta * 0.06;
    sparkle.life -= delta * 0.00065;
    ctx.globalAlpha = Math.max(0, sparkle.life);
    ctx.fillStyle = state.palette.dust;
    ctx.beginPath();
    ctx.arc(sparkle.x, sparkle.y, sparkle.size * sparkle.life, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawScene(width, height, time) {
  switch (state.scene.id) {
    case "eyes":
      drawEyes(width, height, time);
      break;
    case "rose":
      drawRose(width, height, time);
      break;
    case "heart":
      drawHeart(width, height, time);
      break;
    case "birthday":
      drawBirthday(width, height, time);
      break;
    case "neon-eye":
      drawEyes(width, height, time, true);
      break;
    case "ascii-wave":
      drawAsciiWave(width, height, time);
      break;
    case "couple":
      drawCouple(width, height, time);
      break;
    case "butterfly":
      drawButterfly(width, height, time);
      break;
    case "portrait":
    case "photo-ascii":
      drawPortrait(width, height);
      break;
    case "globe":
      drawGlobe(width, height, time);
      break;
    case "love-heart":
      drawHeart(width, height, time, "I ♥ YOU");
      break;
    default:
      drawEyes(width, height, time);
  }
}

function render(timestamp) {
  const delta = state.lastFrame ? Math.min(timestamp - state.lastFrame, 40) : 16;
  state.lastFrame = timestamp;
  if (state.playing) state.elapsed += delta;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  ctx.clearRect(0, 0, width, height);
  drawDust(width, height, state.elapsed);
  drawScene(width, height, state.elapsed);
  drawSparkles(delta);
  window.requestAnimationFrame(render);
}

function createSparkles(x, y) {
  for (let index = 0; index < 18; index += 1) {
    const angle = Math.PI * 2 * index / 18 + Math.random() * 0.15;
    const speed = 0.5 + Math.random() * 2;
    state.sparkles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1,
      size: 1 + Math.random() * 2.2,
    });
  }
}

pauseButton.addEventListener("click", () => {
  state.playing = !state.playing;
  pauseButton.setAttribute("aria-pressed", String(!state.playing));
  pauseButton.setAttribute("aria-label", state.playing ? "Pause animation" : "Resume animation");
  document.querySelector("#pause-icon").textContent = state.playing ? "Ⅱ" : "▶";
});

trailButton.addEventListener("click", () => {
  state.trail = !state.trail;
  trailButton.setAttribute("aria-pressed", String(state.trail));
  trailButton.setAttribute("aria-label", state.trail ? "Hide light trail" : "Show light trail");
});

randomButton.addEventListener("click", () => {
  const candidates = scenes.filter((scene) => scene.id !== state.scene.id);
  selectScene(candidates[Math.floor(Math.random() * candidates.length)]);
});

paletteSelect.addEventListener("change", (event) => {
  state.palette = palettes[event.target.value];
});

uploadButton.addEventListener("click", () => imageInput.click());

imageInput.addEventListener("change", (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    studioStatus.textContent = "Please choose an image file.";
    imageInput.value = "";
    return;
  }
  const objectUrl = URL.createObjectURL(file);
  const image = new Image();
  image.onload = () => {
    state.uploadedImage = image;
    state.portraitData = preparePortrait(image);
    studioStatus.textContent = "Image ready. It stays on this device and is never uploaded.";
    URL.revokeObjectURL(objectUrl);
  };
  image.onerror = () => {
    studioStatus.textContent = "That image could not be opened. Try another file.";
    URL.revokeObjectURL(objectUrl);
  };
  image.src = objectUrl;
});

canvas.addEventListener("pointermove", (event) => {
  const bounds = canvas.getBoundingClientRect();
  state.pointer.x = event.clientX - bounds.left;
  state.pointer.y = event.clientY - bounds.top;
  state.pointer.active = true;
});

canvas.addEventListener("pointerleave", () => {
  state.pointer.active = false;
});

canvas.addEventListener("click", (event) => {
  const bounds = canvas.getBoundingClientRect();
  createSparkles(event.clientX - bounds.left, event.clientY - bounds.top);
});

window.addEventListener("resize", resizeCanvas);
createSceneCards();
resizeCanvas();
window.requestAnimationFrame(render);
