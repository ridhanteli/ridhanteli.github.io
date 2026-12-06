const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
const progress = document.querySelector(".reading-progress");
const navigation = Array.from(document.querySelectorAll('nav a[href^="#"]'), link => ({
  link,
  section: document.getElementById(link.hash.slice(1))
}));
const contact = document.getElementById("contact");
let activeNavigation = null;
let scrollFrame = 0;

function updateProgress() {
  const distance = document.documentElement.scrollHeight - window.innerHeight;
  const fraction = distance > 0 ? Math.max(0, Math.min(1, scrollY / distance)) : 0;
  const threshold = Math.max(110, window.innerHeight * .27);
  const current = contact.getBoundingClientRect().top <= threshold
    ? null
    : [...navigation].reverse().find(({ section }) => section.getBoundingClientRect().top <= threshold)?.link;
  if (current !== activeNavigation) {
    activeNavigation?.removeAttribute("aria-current");
    current?.setAttribute("aria-current", "location");
    activeNavigation = current;
  }
  progress.style.transform = `scaleX(${fraction})`;
  scrollFrame = 0;
}

function scheduleProgress() {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(updateProgress);
}

window.addEventListener("scroll", scheduleProgress, { passive: true });
window.addEventListener("resize", scheduleProgress);
window.addEventListener("load", scheduleProgress, { once: true });
updateProgress();

if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      target.classList.remove("is-pending");
      revealObserver.unobserve(target);
    }
  }, { rootMargin: "0px 0px 20px" });

  for (const item of document.querySelectorAll(".reveal")) {
    if (item.getBoundingClientRect().top > innerHeight && !motionPreference.matches) {
      item.classList.add("is-pending");
      revealObserver.observe(item);
    }
  }

}

const tau = 2 * Math.PI;

function fitCanvas(canvas, context) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const ratio = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { width, height };
}

function line(context, points, color, weight = 1, closed = false) {
  context.beginPath();
  context.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) context.lineTo(...points[i]);
  if (closed) context.closePath();
  context.strokeStyle = color;
  context.lineWidth = weight;
  context.stroke();
}

function dot(context, x, y, radius, color) {
  context.beginPath();
  context.arc(x, y, radius, 0, tau);
  context.fillStyle = color;
  context.fill();
}

function grid(context, width, height, color) {
  const spacing = 24;
  context.beginPath();
  for (let x = width / 2 % spacing; x < width; x += spacing) {
    context.moveTo(x, 0);
    context.lineTo(x, height);
  }
  for (let y = height / 2 % spacing; y < height; y += spacing) {
    context.moveTo(0, y);
    context.lineTo(width, y);
  }
  context.strokeStyle = color;
  context.lineWidth = 1;
  context.stroke();
}

function ellipse(context, x, y, rx, ry, angle, color) {
  context.beginPath();
  context.ellipse(x, y, rx, ry, angle, 0, tau);
  context.strokeStyle = color;
  context.lineWidth = 1;
  context.stroke();
}

function globe(context, unit, time, xShift, yShift) {
  const roll = -.28 + xShift * .21;
  const pitch = .29 + yShift * .20;
  const size = unit * .29;
  const color = "#315c70";
  const project = (latitude, longitude) => {
    const ridge = 1 + .075 * Math.sin(longitude * 5 + latitude * 7 + time * .9)
      * Math.cos(latitude * 2) ** 2;
    const x = Math.cos(latitude) * Math.cos(longitude) * ridge;
    const y = Math.sin(latitude) * ridge;
    const z = Math.cos(latitude) * Math.sin(longitude) * ridge;
    const py = y * Math.cos(pitch) - z * Math.sin(pitch);
    const pz = y * Math.sin(pitch) + z * Math.cos(pitch);
    return [
      size * (x * Math.cos(roll) - py * Math.sin(roll)),
      size * (x * Math.sin(roll) + py * Math.cos(roll)),
      pz
    ];
  };

  ellipse(context, 0, 0, size * 1.52, size * .41, roll - .11, "#486e8180");
  ellipse(context, 0, 0, size * 1.65, size * .55, roll - .11, "#486e8147");

  for (let ring = -12; ring <= 12; ring++) {
    const latitude = ring * .115;
    const points = Array.from({ length: 121 }, (_, step) => project(latitude, step * tau / 120));
    line(context, points.map(([x, y]) => [x, y]), "#315c7042", .8);
    context.beginPath();
    for (let step = 0; step < 120; step++) {
      const [x, y, depth] = points[step];
      const [nextX, nextY] = points[step + 1];
      if (depth > .04) {
        context.moveTo(x, y);
        context.lineTo(nextX, nextY);
      }
    }
    context.strokeStyle = color + "99";
    context.lineWidth = .8;
    context.stroke();
    for (let step = 0; step < 120; step += 2) {
      const [x, y, depth] = points[step];
      if (depth > .16 && Math.sin(step * .53 + ring * 1.9) > .94) {
        dot(context, x, y, 1.35, "#9b571d");
      }
    }
  }
  const t = time * .35;
  dot(context, Math.cos(t) * size * 1.44, Math.sin(t) * size * .43 - Math.cos(t) * size * .52, 3, "#a0672d");
}

function rocket(context, unit, time, xShift, yShift) {
  const scale = unit / 290;
  context.rotate(-.27 + xShift * .15);
  context.translate(0, yShift * 7 + Math.sin(time * 1.5) * 4);
  context.scale(scale, scale);
  const color = "#345e62";

  for (let ring = 1; ring <= 5; ring++) {
    ellipse(context, 0, 55 + ring * 8, 35 + ring * 13, 8 + ring * 3, 0, "#46696b35");
  }
  context.fillStyle = "#f9f5e8";
  context.beginPath();
  context.moveTo(0, -103);
  context.quadraticCurveTo(19, -85, 20, -56);
  context.lineTo(20, 53);
  context.lineTo(-20, 53);
  context.lineTo(-20, -56);
  context.quadraticCurveTo(-19, -85, 0, -103);
  context.fill();
  context.strokeStyle = color;
  context.lineWidth = 1.3;
  context.stroke();
  line(context, [[-20, 15], [-38, 58], [-19, 48]], color, 1.3);
  line(context, [[20, 15], [38, 58], [19, 48]], color, 1.3);
  line(context, [[-19, -47], [19, -47]], "#a0672d", 2);
  line(context, [[-19, -39], [19, -39]], "#a0672d85");
  line(context, [[0, -36], [0, 38]], "#345e6266");
  context.setLineDash([3, 7]);
  line(context, [[0, -118], [0, -135]], "#a0672d");
  line(context, [[0, 61], [0, 101]], "#a0672d");
  context.setLineDash([]);
}

function morvek(context, unit, time, xShift, yShift) {
  const radius = unit * .24;
  const angle = -.2 + xShift * .25 + Math.sin(time * .5) * .055;
  context.rotate(angle);
  for (let layer = 6; layer >= 0; layer--) {
    const offset = (layer - 3) * unit * .062;
    const wave = Math.sin(time * 1.2 + layer * .9) * unit * .016;
    const y = offset + wave + yShift * layer;
    const corners = [[-radius, y], [0, y - radius * .48], [radius, y], [0, y + radius * .48]];
    line(context, corners, layer === 3 ? "#a0672d" : "#315c7090", layer === 3 ? 1.8 : 1.1, true);
    for (const [x, cornerY] of corners) dot(context, x, cornerY, layer === 3 ? 2.5 : 1.6, "#315c70");
  }
}

function fireStudy(context, unit) {
  const radius = unit * .35;
  context.rotate(-.18);
  for (let band = -10; band <= 10; band++) {
    for (let step = 0; step < 75; step++) {
      const a = step * tau / 75;
      const b = band * .12;
      const front = Math.sin(a) * Math.cos(b);
      if (front < 0) continue;
      const flare = Math.sin(a * 17 + band) * Math.cos(a * 5 - band * 2);
      const color = flare > .46 ? "#973d1b" : "#a5573562";
      dot(context, radius * Math.cos(a) * Math.cos(b), radius * Math.sin(b), flare > .46 ? 1.6 : .85, color);
    }
  }
  ellipse(context, 0, 0, radius * 1.46, radius * .39, -.26, "#89563380");
  ellipse(context, 0, 0, radius * 1.56, radius * .48, -.26, "#89563355");
}

function drawStudy(canvas, illustration, gridColor) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const draw = () => {
    const { width, height } = fitCanvas(canvas, context);
    if (!width || !height) return;
    grid(context, width, height, gridColor);
    context.save();
    context.translate(width / 2, height / 2);
    illustration(context, Math.min(width, height), 0, 0, 0);
    context.restore();
  };
  draw();
  if ("ResizeObserver" in window) new ResizeObserver(draw).observe(canvas);
  else window.addEventListener("resize", draw);
}

function makeRocketMesh() {
  const profile = [
    [-1.23, .002, "tip"], [-1.19, .048, "tip"], [-1.08, .104, "tip"],
    [-.93, .132, "tip"], [-.87, .139, "paper"], [-.56, .139, "paper"],
    [-.54, .14, "stripe"], [-.47, .14, "paper"], [.62, .139, "paper"],
    [.66, .141, "stripe"], [.75, .141, "paper"], [.86, .136, "rim"],
    [.90, .111, "rim"]
  ];
  const mesh = [];
  const slices = 32;
  const radialPoint = (angle, y, radius) => [radius * Math.cos(angle), y, radius * Math.sin(angle)];

  for (let band = 1; band < profile.length; band++) {
    const [upperY, upperR] = profile[band - 1];
    const [lowerY, lowerR] = profile[band];
    for (let slice = 0; slice < slices; slice++) {
      const a = tau * slice / slices;
      const b = tau * (slice + 1) / slices;
      mesh.push({
        surface: profile[band][2],
        angle: (a + b) / 2,
        vertices: [
          radialPoint(a, upperY, upperR), radialPoint(a, lowerY, lowerR),
          radialPoint(b, lowerY, lowerR), radialPoint(b, upperY, upperR)
        ]
      });
    }
  }
  mesh.push({
    surface: "rim",
    angle: 0,
    vertices: Array.from({ length: slices }, (_, slice) => radialPoint(tau * slice / slices, .901, .111))
  });

  for (let fin = 0; fin < 3; fin++) {
    const plane = .3 + fin * tau / 3;
    const outline = [[.39, .136], [.65, .36], [.88, .34], [.82, .136]];
    const front = outline.map(([y, radius]) => radialPoint(plane - .048, y, radius));
    const back = outline.map(([y, radius]) => radialPoint(plane + .048, y, radius));
    mesh.push({ surface: "fin", angle: plane + Math.PI / 2, vertices: front });
    mesh.push({ surface: "fin", angle: plane - Math.PI / 2, vertices: back });
    for (let edge = 0; edge < outline.length; edge++) {
      const next = (edge + 1) % outline.length;
      mesh.push({ surface: "rim", angle: plane, vertices: [front[edge], front[next], back[next], back[edge]] });
    }
  }
  return mesh;
}

const rocketMesh = makeRocketMesh();
const rocketMaterials = {
  tip: [187, 101, 49],
  stripe: [171, 94, 52],
  paper: [247, 241, 221],
  fin: [73, 113, 122],
  rim: [52, 71, 74]
};

function drawRocket(context, unit, rotation, pitch, roll) {
  const cosSpin = Math.cos(rotation);
  const sinSpin = Math.sin(rotation);
  const cosPitch = Math.cos(pitch);
  const sinPitch = Math.sin(pitch);
  const cosRoll = Math.cos(roll);
  const sinRoll = Math.sin(roll);
  const project = ([x, y, z]) => {
    const spinX = x * cosSpin + z * sinSpin;
    const spinZ = z * cosSpin - x * sinSpin;
    const pitchY = y * cosPitch - spinZ * sinPitch;
    const depth = y * sinPitch + spinZ * cosPitch;
    const scale = unit * .32 * (3.7 / (3.7 - depth));
    return [(spinX * cosRoll - pitchY * sinRoll) * scale, (spinX * sinRoll + pitchY * cosRoll) * scale, depth];
  };
  const faces = rocketMesh.map(face => {
    const points = face.vertices.map(project);
    const depth = points.reduce((sum, point) => sum + point[2], 0) / points.length;
    return { ...face, points, depth };
  }).sort((a, b) => a.depth - b.depth);

  for (const { surface, points, angle } of faces) {
    const light = .76 + .22 * Math.cos(angle - rotation + 1.25);
    const [r, g, b] = rocketMaterials[surface].map(channel => Math.round(channel * light + (1 - light) * 36));
    context.beginPath();
    context.moveTo(points[0][0], points[0][1]);
    for (const [x, y] of points.slice(1)) context.lineTo(x, y);
    context.closePath();
    context.fillStyle = `rgb(${r} ${g} ${b})`;
    context.strokeStyle = context.fillStyle;
    context.lineWidth = .6;
    context.fill();
    context.stroke();
  }
}

function rocketModel(context, unit, time, xShift, yShift) {
  drawRocket(context, unit * .9, time * .43 + xShift * .8, .12 + yShift * .16, .25);
}

function startFlightIllustration() {
  const canvas = document.getElementById("tars-model");
  const context = canvas.getContext("2d");
  if (!context) return;
  const stage = canvas.parentElement;
  let size = fitCanvas(canvas, context);
  let pending = false;
  let visible = true;

  function draw() {
    pending = false;
    const { width, height } = size;
    if (!width || !height) return;
    const rect = stage.getBoundingClientRect();
    const progress = Math.max(0, Math.min(1, (innerHeight - rect.top) / (innerHeight + rect.height)));
    const position = motionPreference.matches ? .52 : progress;
    const lift = (position - .5) * height * .15;
    context.clearRect(0, 0, width, height);
    context.save();
    context.translate(width / 2, height * .515 - lift);
    drawRocket(context, Math.min(width, height), .45 + position * tau, -.22 + position * .52, .52 - position * .47);
    context.restore();
    stage.dataset.rendered = "";
  }

  function schedule() {
    if (pending || !visible) return;
    pending = true;
    requestAnimationFrame(draw);
  }

  function resize() {
    size = fitCanvas(canvas, context);
    draw();
  }

  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(stage);
  else window.addEventListener("resize", resize);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) schedule();
    }, { rootMargin: "80px" }).observe(stage);
  }
  window.addEventListener("scroll", () => {
    if (!motionPreference.matches) schedule();
  }, { passive: true });
  motionPreference.addEventListener("change", schedule);
  draw();
}

drawStudy(document.getElementById("fire-sketch"), fireStudy, "#87513218");
drawStudy(document.getElementById("rocket-sketch"), rocket, "#3a716818");

function startProjectSketches() {
  const canvas = document.getElementById("sketch");
  const context = canvas.getContext("2d");
  if (!context) return;

  const view = document.getElementById("instrument-view");
  const link = document.getElementById("sketch-link");
  const controls = document.querySelector(".instrument-controls");
  const toggle = document.getElementById("motion-toggle");
  const sketches = {
    emberline: { name: "Emberline", draw: globe },
    "tars-v": { name: "TARS V", draw: rocketModel },
    morvek: { name: "Morvek", draw: morvek }
  };
  const pointer = { x: 0, y: 0 };
  const position = { x: 0, y: 0 };
  let size = fitCanvas(canvas, context);
  let current = "emberline";
  let paused = motionPreference.matches;
  let inView = true;
  let frame = 0;
  let previousTime = 0;
  let elapsed = 0;
  let selectedAt = -1;

  function draw(time) {
    frame = 0;
    if (previousTime && !paused) elapsed += Math.min((time - previousTime) / 1000, .05);
    previousTime = time;
    const { width, height } = size;
    if (!width || !height) return;
    context.clearRect(0, 0, width, height);
    grid(context, width, height, "#4575861d");
    position.x += ((paused ? 0 : pointer.x) - position.x) * .09;
    position.y += ((paused ? 0 : pointer.y) - position.y) * .09;
    context.save();
    context.translate(width / 2, height * .51);
    const unit = Math.min(height, width);
    const reveal = paused ? 1 : Math.min(1, (elapsed - selectedAt) * 2.5);
    const scale = .94 + .06 * reveal;
    context.scale(scale, scale);
    sketches[current].draw(context, unit, elapsed, position.x, position.y);
    context.restore();
    view.dataset.rendered = "";
    if (!paused && inView && !document.hidden) requestDraw();
  }

  function requestDraw() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function resetClock() {
    previousTime = 0;
    requestDraw();
  }

  function updateToggle() {
    toggle.textContent = paused ? "Play motion" : "Pause motion";
  }

  toggle.addEventListener("click", () => {
    paused = !paused;
    updateToggle();
    resetClock();
  });

  motionPreference.addEventListener("change", event => {
    paused = event.matches;
    updateToggle();
    resetClock();
  });

  controls.addEventListener("click", event => {
    const button = event.target.closest("button[data-sketch]");
    if (!button || button.dataset.sketch === current) return;
    current = button.dataset.sketch;
    selectedAt = elapsed;
    for (const item of controls.querySelectorAll("button")) item.setAttribute("aria-pressed", String(item === button));
    link.firstChild.nodeValue = `${sketches[current].name} `;
    link.hash = current;
    requestDraw();
  });

  view.addEventListener("pointermove", event => {
    if (event.pointerType === "touch" || paused) return;
    const rect = view.getBoundingClientRect();
    pointer.x = (event.clientX - rect.left) / rect.width * 2 - 1;
    pointer.y = (event.clientY - rect.top) / rect.height * 2 - 1;
  });
  view.addEventListener("pointerleave", () => {
    pointer.x = 0;
    pointer.y = 0;
  });

  function resize() {
    size = fitCanvas(canvas, context);
    requestDraw();
  }

  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener("resize", resize);

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView) resetClock();
    }).observe(view);
  }
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && inView) resetClock();
  });
  controls.hidden = false;
  toggle.hidden = false;
  updateToggle();
  requestDraw();
}

startProjectSketches();
startFlightIllustration();


const copyBio = document.getElementById("copy-bio");
if (copyBio && navigator.clipboard) {
  copyBio.hidden = false;
  copyBio.addEventListener("click", async () => {
    const status = document.getElementById("bio-status");
    try {
      await navigator.clipboard.writeText(document.getElementById("short-bio").textContent);
      status.textContent = "Bio copied.";
    } catch {
      status.textContent = "Select the bio to copy it manually.";
    }
  });
}
