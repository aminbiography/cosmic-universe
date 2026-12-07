// Starfield and interactive Solar System controls.
// Draws the decorative deep-space background and connects the settings UI.
(() => {
  // Get the background canvas and its 2D drawing context.
  const canvas = document.getElementById('starfield');
  const ctx = canvas.getContext('2d');
  let stars = [];
  let width = 0;
  let height = 0;

  // Fit the canvas to the viewport and create a randomized star field.
  function createStars() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.min(260, Math.floor((width * height) / 5200));
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: Math.random() * 1.25 + 0.2,
      alpha: Math.random() * 0.65 + 0.2,
      phase: Math.random() * Math.PI * 2
    }));
  }

  // Distant spiral galaxies sit behind the Solar System; positions are viewport-relative.
  const galaxies = [
    { x: 0.13, y: 0.25, rx: 82, ry: 25, angle: -0.42, hue: 205, scale: 1.0 },
    { x: 0.84, y: 0.22, rx: 66, ry: 20, angle: 0.55, hue: 278, scale: 0.85 },
    { x: 0.78, y: 0.78, rx: 92, ry: 28, angle: -0.25, hue: 190, scale: 1.1 },
    { x: 0.16, y: 0.78, rx: 48, ry: 16, angle: 0.7, hue: 30, scale: 0.7 }
  ];

  // Draw one soft spiral galaxy with a glowing core and faint spiral-arm points.
  function drawGalaxy(galaxy, time) {
    const x = galaxy.x * width;
    const y = galaxy.y * height;
    const pulse = 0.92 + Math.sin(time * 0.18 + galaxy.x * 8) * 0.08;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(galaxy.angle);
    ctx.scale(galaxy.scale, galaxy.scale);

    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, galaxy.rx * 1.35);
    glow.addColorStop(0, `hsla(${galaxy.hue}, 85%, 82%, ${0.20 * pulse})`);
    glow.addColorStop(0.22, `hsla(${galaxy.hue}, 78%, 62%, ${0.12 * pulse})`);
    glow.addColorStop(0.62, `hsla(${galaxy.hue}, 75%, 48%, 0.035)`);
    glow.addColorStop(1, `hsla(${galaxy.hue}, 75%, 40%, 0)`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(0, 0, galaxy.rx * 1.35, galaxy.ry * 2.3, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = `hsla(${galaxy.hue}, 75%, 72%, ${0.10 * pulse})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, galaxy.rx, galaxy.ry, 0, 0, Math.PI * 2);
    ctx.fill();

    const core = ctx.createRadialGradient(0, 0, 0, 0, 0, galaxy.rx * 0.34);
    core.addColorStop(0, 'rgba(255,245,220,0.48)');
    core.addColorStop(0.25, `hsla(${galaxy.hue}, 85%, 78%, 0.22)`);
    core.addColorStop(1, 'rgba(180,200,255,0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.ellipse(0, 0, galaxy.rx * 0.42, galaxy.ry * 1.2, 0, 0, Math.PI * 2);
    ctx.fill();

    for (let arm = 0; arm < 2; arm++) {
      for (let i = 0; i < 46; i++) {
        const t = i / 45;
        const angle = t * Math.PI * 2.2 + arm * Math.PI;
        const radius = 5 + t * galaxy.rx * 0.9;
        const px = Math.cos(angle) * radius;
        const py = Math.sin(angle) * radius * (galaxy.ry / galaxy.rx);
        ctx.beginPath();
        ctx.arc(px, py, 0.45 + (1 - t) * 0.75, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${galaxy.hue + 12}, 90%, ${72 + t * 12}%, ${(1 - t) * 0.20 * pulse})`;
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Store the animation frame ID so the loop can be stopped when the page is hidden.
  let frame = 0;
  // Redraw galaxies and twinkling stars on every animation frame.
  function drawStars() {
    ctx.clearRect(0, 0, width, height);
    const time = performance.now() / 1000;
    galaxies.forEach(galaxy => drawGalaxy(galaxy, time));
    for (const star of stars) {
      const shimmer = 0.72 + Math.sin(time * 1.2 + star.phase) * 0.28;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(220, 233, 255, ${star.alpha * shimmer})`;
      ctx.fill();
    }
    frame = requestAnimationFrame(drawStars);
  }

  // Cache the Solar System and settings controls for event handlers.
  const system = document.getElementById('solarSystem');
  const pauseButton = document.getElementById('pauseButton');
  const labelsButton = document.getElementById('labelsButton');
  const resetButton = document.getElementById('resetButton');
  const speedRange = document.getElementById('speedRange');
  const speedValue = document.getElementById('speedValue');
  const settingsPanel = document.getElementById('systemSettings');
  const desktopSettingsButton = document.getElementById('desktopSettingsButton');
  const settingsCloseButton = document.getElementById('settingsCloseButton');

  // Toggle the desktop settings popover and synchronize its accessibility state.
  function setDesktopSettings(open) {
    settingsPanel.classList.toggle('settings-visible', open);
    desktopSettingsButton.setAttribute('aria-expanded', String(open));
  }

  desktopSettingsButton.addEventListener('click', () => {
    const isOpen = settingsPanel.classList.contains('settings-visible');
    setDesktopSettings(!isOpen);
  });

  settingsCloseButton.addEventListener('click', () => setDesktopSettings(false));

  document.addEventListener('click', (event) => {
    if (window.innerWidth > 600 &&
        settingsPanel.classList.contains('settings-visible') &&
        !settingsPanel.contains(event.target) &&
        !desktopSettingsButton.contains(event.target)) {
      setDesktopSettings(false);
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') setDesktopSettings(false);
  });

  // Pause or resume the CSS orbit animations.
  pauseButton.addEventListener('click', () => {
    const paused = system.classList.toggle('paused');
    pauseButton.setAttribute('aria-pressed', String(paused));
    pauseButton.innerHTML = paused ? '▶ <span>Play</span>' : 'Ⅱ <span>Pause</span>';
  });

  // Show or hide the Sun and planet labels.
  labelsButton.addEventListener('click', () => {
    const hidden = system.classList.toggle('hide-labels');
    labelsButton.setAttribute('aria-pressed', String(hidden));
    labelsButton.innerHTML = hidden ? '◎ <span>Show labels</span>' : '◎ <span>Hide labels</span>';
  });

  // Change the CSS speed multiplier used by all orbit durations.
  speedRange.addEventListener('input', () => {
    const speed = Number(speedRange.value);
    system.style.setProperty('--orbit-speed', speed);
    speedValue.value = `${speed.toFixed(1)}×`;
  });

  // Restore the default speed, labels, and animation state.
  resetButton.addEventListener('click', () => {
    system.classList.remove('paused', 'hide-labels');
    system.style.setProperty('--orbit-speed', '1');
    speedRange.value = '1';
    speedValue.value = '1.0×';
    pauseButton.setAttribute('aria-pressed', 'false');
    pauseButton.innerHTML = 'Ⅱ <span>Pause</span>';
    labelsButton.setAttribute('aria-pressed', 'false');
    labelsButton.innerHTML = '◎ <span>Hide labels</span>';
  });

  // Keep the canvas fitted to the window and start the background animation.
  window.addEventListener('resize', createStars);
  createStars();
  drawStars();
  window.addEventListener('pagehide', () => cancelAnimationFrame(frame), { once: true });
})();
