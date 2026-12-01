(() => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const chapters = new Map();
  const airplane = new Path2D("M-49 3 L-39 1 L-47 -15 L-41 -15 L-27 -3 L-8 -6 L-19 -31 L-12 -32 L10 -7 L31 -9 Q48 -9 49 -3 Q50 2 34 6 L12 8 L-7 29 L-15 29 L-4 9 L-31 10 L-45 16 L-50 15 L-43 8 Z");
  const horse = new Path2D("M-44 -9 C-37 -25 -19 -20 -6 -17 C5 -15 12 -21 19 -31 L32 -48 L34 -57 L39 -50 L45 -55 L45 -46 L57 -34 L55 -29 L47 -27 L37 -33 C29 -22 31 -10 23 0 C12 9 -3 8 -14 5 C-24 3 -32 11 -41 5 C-45 1 -47 -3 -44 -9 Z");

  function drawHorse(context, time) {
    const stride = time * Math.PI * 2;
    const legs = [[-34, 0, 0], [15, -1, 2.4], [-34, 0, .85], [15, -1, 3.2]];
    legs.forEach(([x, y, phase], index) => {
      const swing = Math.sin(stride + phase);
      const lift = Math.max(0, Math.cos(stride + phase));
      const rear = x < 0;
      const knee = x + (rear ? -7 : 6) + swing * 11;
      const foot = x + swing * 24;
      context.globalAlpha = index < 2 ? .56 : 1;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(knee, 12 - lift * 4);
      context.lineTo(foot, 29 - lift * 15);
      context.lineTo(foot + 4, 29 - lift * 15);
      context.stroke();
    });
    context.globalAlpha = 1;
    context.beginPath();
    context.moveTo(-42, -10);
    context.bezierCurveTo(-59, -21, -64, 3, -80, -1 + Math.sin(stride) * 5);
    context.stroke();
    context.fill(horse);
  }

  function draw(chapter, progress, time) {
    const { canvas, context, flying } = chapter;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const density = Math.min(window.devicePixelRatio || 1, 2);
    const pixelsWide = Math.round(width * density);
    const pixelsHigh = Math.round(height * density);
    if (canvas.width !== pixelsWide || canvas.height !== pixelsHigh) {
      canvas.width = pixelsWide;
      canvas.height = pixelsHigh;
    }
    context.setTransform(density, 0, 0, density, 0, 0);
    context.clearRect(0, 0, width, height);

    const dark = document.documentElement.classList.contains("lookbook");
    const route = flying ? height * .64 : height * .8;
    context.strokeStyle = dark ? "#c9a66b70" : "#72533065";
    context.lineWidth = 1;
    context.setLineDash(flying ? [5, 6] : []);
    context.beginPath();
    context.moveTo(12, route);
    context.lineTo(width - 12, flying ? height * .38 : route);
    context.stroke();
    context.setLineDash([]);

    const scale = height / 130;
    const margin = 87 * scale;
    const x = margin + (width - 2 * margin) * progress;
    const y = flying ? height * (.64 - .26 * progress) : route - 29 * scale - Math.max(0, Math.sin(time * Math.PI * 2)) * 4 * scale;
    context.save();
    context.translate(x, y);
    context.scale(scale, scale);
    context.fillStyle = context.strokeStyle = dark ? "#e1bd80" : "#725330";
    context.lineWidth = 4;
    context.lineCap = "round";
    context.lineJoin = "round";
    if (flying) {
      context.rotate(-.11);
      context.fill(airplane);
    } else {
      drawHorse(context, time);
    }
    context.restore();
  }

  for (const id of ["aviation", "equestrian"]) {
    const section = document.getElementById(id);
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!section || !context) continue;
    canvas.className = "collection-motion";
    canvas.setAttribute("aria-hidden", "true");
    section.querySelector("h2").after(canvas);
    const chapter = { canvas, context, flying: id === "aviation", frame: 0 };
    chapters.set(id, chapter);
    new ResizeObserver(() => {
      if (!chapter.frame) draw(chapter, .5, 0);
    }).observe(canvas);
  }

  function play(chapter) {
    if (!chapter) return;
    cancelAnimationFrame(chapter.frame);
    chapter.frame = 0;
    if (reducedMotion.matches) {
      draw(chapter, .5, 0);
      return;
    }
    const start = performance.now();
    function tick(now) {
      const elapsed = Math.max(0, now - start);
      const progress = Math.min(elapsed / 1250, 1);
      draw(chapter, progress, elapsed / 260);
      chapter.frame = progress < 1 ? requestAnimationFrame(tick) : 0;
    }
    chapter.frame = requestAnimationFrame(tick);
  }

  function selectedChapter() {
    return chapters.get(location.hash.slice(1));
  }

  window.addEventListener("hashchange", () => play(selectedChapter()));
  reducedMotion.addEventListener("change", () => {
    if (!reducedMotion.matches) return;
    for (const chapter of chapters.values()) {
      cancelAnimationFrame(chapter.frame);
      chapter.frame = 0;
      draw(chapter, .5, 0);
    }
  });
  document.addEventListener("click", event => {
    const link = event.target.closest("a[href^='#']");
    if (link && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey && link.hash === location.hash) {
      play(selectedChapter());
    }
  });
  window.addEventListener("pageshow", () => play(selectedChapter()));
})();
