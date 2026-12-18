(() => {
  "use strict";

  const scene = document.querySelector("[data-scene]");
  const canvas = scene?.querySelector("canvas");
  const ctx = canvas?.getContext("2d");
  if (!ctx) return;

  const controls = scene.querySelector(".controls");
  const modeButtons = [...controls.querySelectorAll("[data-mode]")];
  const playButton = controls.querySelector("[data-play]");
  const tourButton = controls.querySelector("[data-tour]");
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const tau = Math.PI * 2;
  const shapeDetails = {
    torus: ["01 / 03", "TORUS", "Кольцо"],
    wave: ["02 / 03", "WAVE", "Волна"],
    sphere: ["03 / 03", "SPHERE", "Сфера"],
  };

  // A shared point count lets us morph one geometry into another.
  const rows = 27;
  const columns = 54;
  const steps = Array.from({ length: rows * columns }, (_, index) => ({
    u: (index % columns) / columns,
    v: Math.floor(index / columns) / (rows - 1),
  }));

  function torus({ u, v }) {
    const major = u * tau;
    const minor = v * tau;
    const radius = 1.02 + 0.43 * Math.cos(minor);
    return [radius * Math.cos(major), 0.43 * Math.sin(minor), radius * Math.sin(major)];
  }

  function wave({ u, v }) {
    const x = (u - 0.5) * 2.85;
    const z = (v - 0.5) * 2.3;
    return [x, 0.28 * Math.sin(3 * x + z) + 0.19 * Math.cos(4 * z), z];
  }

  function sphere({ u, v }) {
    const longitude = u * tau;
    const latitude = Math.acos(1 - 2 * v);
    const radius = 1.12 + 0.07 * Math.cos(8 * longitude + 3 * latitude);
    return [
      radius * Math.cos(longitude) * Math.sin(latitude),
      radius * Math.cos(latitude),
      radius * Math.sin(longitude) * Math.sin(latitude),
    ];
  }

  const shapes = { torus, wave, sphere };
  const palettes = { torus: [110, 164], wave: [175, 213], sphere: [26, 62] };
  const requested = new URLSearchParams(location.search).get("shape");
  const initial = Object.hasOwn(shapes, requested) ? requested : "torus";

  let currentMode = initial;
  let target = steps.map(shapes[initial]);
  let origin = target;
  let morphStart = -1000;
  let width = 0;
  let height = 0;
  let paused = motion.matches;
  let frame = 0;
  let lastFrame = null;
  let time = 0;
  let yaw = 0;
  let touring = false;
  let nextTour = 0;
  let tilt = 0;
  const pointer = { x: 0, y: 0 };

  function mix(a, b, ratio) {
    return a + (b - a) * ratio;
  }

  function morphProgress() {
    const progress = Math.min(1, Math.max(0, (time - morphStart) / 0.95));
    return progress * progress * (3 - 2 * progress);
  }

  function interpolate(from, to, ratio) {
    return from.map((value, axis) => mix(value, to[axis], ratio));
  }

  // Rotate in 3D, then scale by depth to project onto the canvas.
  function project(point, index, rotation) {
    const [x, baseY, z] = point;
    const y = baseY + 0.07 * Math.sin(time * 2 + index * 0.064);
    const turnedX = x * rotation.cy - z * rotation.sy;
    const turnedZ = x * rotation.sy + z * rotation.cy;
    const turnedY = y * rotation.ct - turnedZ * rotation.st;
    const depth = y * rotation.st + turnedZ * rotation.ct;
    const scale = Math.min(width * (width > 850 ? .63 : 1), height) * 0.32 / (1 - depth * 0.17);

    return {
      x: width * (width > 850 ? 0.70 : 0.5) + turnedX * scale,
      y: height * 0.48 + turnedY * scale,
      depth,
    };
  }

  function draw() {
    if (!width || !height) return;

    ctx.clearRect(0, 0, width, height);
    const angle = time * 0.38 + yaw + 0.35;
    const pitch = 0.67 + tilt;
    const rotation = { cy: Math.cos(angle), sy: Math.sin(angle), ct: Math.cos(pitch), st: Math.sin(pitch) };
    const ratio = morphProgress();
    const points = target.map((point, index) => project(interpolate(origin[index], point, ratio), index, rotation));
    // Fine wire traces beneath the brighter particle layer.
    ctx.lineWidth = .6;
    ctx.strokeStyle = `hsla(${palettes[currentMode][0]}, 75%, 68%, .18)`;
    for (let row = 0; row < rows; row += 3) {
      ctx.beginPath();
      for (let column = 0; column < columns; column++) {
        const point = points[row * columns + column];
        if (column === 0) ctx.moveTo(point.x, point.y);
        else ctx.lineTo(point.x, point.y);
      }
      if (currentMode !== "wave") ctx.closePath();
      ctx.stroke();
    }
    points.sort((a, b) => a.depth - b.depth);

    const [cool, warm] = palettes[currentMode];
    // A small halo behind each bright point gives depth without per-point shadowBlur.
    for (const point of points) {
      const light = Math.max(0, Math.min(1, (point.depth + 1.5) / 3));
      const size = 0.75 + light * 2.1;
      const hue = Math.round(mix(cool, warm, 1 - light));
      if (light > 0.58) {
        ctx.fillStyle = `hsla(${hue}, 90%, 65%, ${light * 0.12})`;
        ctx.beginPath();
        ctx.arc(point.x, point.y, size * 2.2, 0, tau);
        ctx.fill();
      }
      ctx.fillStyle = `hsla(${hue}, 88%, ${48 + 42 * light}%, ${0.36 + light * 0.64})`;
      ctx.beginPath();
      ctx.arc(point.x, point.y, size, 0, tau);
      ctx.fill();
    }
  }

  function tick(now) {
    if (lastFrame !== null) time += Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    if (touring && time >= nextTour) {
      const modes = Object.keys(shapes);
      selectShape(modes[(modes.indexOf(currentMode) + 1) % modes.length]);
      nextTour = time + 7;
    }
    yaw = mix(yaw, pointer.x * 0.85, 0.07);
    tilt = mix(tilt, pointer.y * 0.35, 0.07);
    draw();
    frame = requestAnimationFrame(tick);
  }

  function schedule() {
    cancelAnimationFrame(frame);
    lastFrame = null;
    if (!paused && !document.hidden && inView) frame = requestAnimationFrame(tick);
    else draw();
  }

  function setPaused(value) {
    paused = value;
    playButton.textContent = paused ? "Запустить" : "Пауза";
    playButton.setAttribute("aria-pressed", String(paused));
    schedule();
  }

  function selectShape(nextMode) {
    if (!Object.hasOwn(shapes, nextMode) || nextMode === currentMode) return;

    const progress = morphProgress();
    origin = target.map((point, index) => interpolate(origin[index], point, progress));
    target = steps.map(shapes[nextMode]);
    currentMode = nextMode;
    morphStart = time;
    if (paused) origin = target;
    nextTour = time + 7;
    updateButtons();
    draw();
  }

  function updateButtons() {
    modeButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.mode === currentMode)));
    const [number, name, description] = shapeDetails[currentMode];
    scene.dataset.mode = currentMode;
    scene.querySelector("[data-shape-number]").textContent = number;
    scene.querySelector("[data-frame-info]").textContent = number.slice(0, 2);
    scene.querySelector("[data-shape-name]").textContent = name;
    scene.querySelector("[data-shape-info]").textContent = `${description} · ${steps.length.toLocaleString("ru-RU")} точек`;
    canvas.setAttribute("aria-label", `Световой объект: ${description}`);
  }

  function resize() {
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.6);
    width = scene.clientWidth;
    height = scene.clientHeight;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    draw();
  }

  modeButtons.forEach((button) => button.addEventListener("click", () => selectShape(button.dataset.mode)));
  playButton.addEventListener("click", () => setPaused(!paused));
  tourButton.addEventListener("click", () => {
    touring = !touring;
    tourButton.setAttribute("aria-pressed", String(touring));
    nextTour = time + 7;
    if (touring && paused) setPaused(false);
  });
  document.addEventListener("visibilitychange", schedule);
  motion.addEventListener("change", (event) => setPaused(event.matches));
  scene.addEventListener("pointermove", (event) => {
    if (paused || (event.pointerType !== "mouse" && event.buttons === 0)) return;
    const bounds = scene.getBoundingClientRect();
    pointer.x = (event.clientX - bounds.left) / bounds.width - 0.5;
    pointer.y = (event.clientY - bounds.top) / bounds.height - 0.5;
  });
  function resetPointer() { pointer.x = 0; pointer.y = 0; }
  scene.addEventListener("pointerleave", resetPointer);
  scene.addEventListener("pointerup", resetPointer);
  scene.addEventListener("pointercancel", resetPointer);
  // Do not spend animation frames on a scene that has scrolled out of view.
  let inView = true;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      schedule();
    }).observe(scene);
  }
  new ResizeObserver(resize).observe(scene);

  scene.classList.add("ready");
  controls.hidden = false;
  resize();
  updateButtons();
  setPaused(paused);
})();
