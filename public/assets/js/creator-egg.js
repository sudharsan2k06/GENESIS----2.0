
document.addEventListener("DOMContentLoaded", () => {
  const title = document.getElementById("creatorTrigger");
  const overlay = document.getElementById("creatorOverlay");
  const closeButton = document.getElementById("creatorClose");
  const card = overlay?.querySelector(".creator-card");
  const canvas = document.getElementById("creatorParticles");

  if (!title || !overlay || !closeButton || !card || !canvas) return;

  const ctx = canvas.getContext("2d");
  let clicks = 0;
  let clickTimer;
  let animationFrame;
  let particles = [];
  let forming = false;
  let startTime = 0;

  function resizeCanvas() {
    const rect = card.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function createTargets(element) {
    const rect = element.getBoundingClientRect();
    const canvasRect = canvas.getBoundingClientRect();

    const offscreen = document.createElement("canvas");
    const octx = offscreen.getContext("2d");

    offscreen.width = canvasRect.width;
    offscreen.height = canvasRect.height;

    const style = getComputedStyle(element);
    octx.font = style.font;
    octx.textAlign = "center";
    octx.textBaseline = "middle";
    octx.fillStyle = "#fff";
    octx.fillText(
      element.textContent.trim(),
      rect.left + rect.width / 2 - canvasRect.left,
      rect.top + rect.height / 2 - canvasRect.top
    );

    const data = octx.getImageData(
      0, 0, offscreen.width, offscreen.height
    ).data;

    const targets = [];

    for (let y = 0; y < offscreen.height; y += 3) {
      for (let x = 0; x < offscreen.width; x += 3) {
        const alpha = data[(y * offscreen.width + x) * 4 + 3];

        if (alpha > 100) {
          targets.push({ x, y });
        }
      }
    }

    return targets;
  }

  function makeParticles() {
    resizeCanvas();

    const symbol = card.querySelector(".creator-symbol");
    const name = card.querySelector("h3");

    const targets = [
      ...createTargets(symbol),
      ...createTargets(name)
    ];

    particles = targets.map(target => ({
      x: Math.random() * canvas.clientWidth,
      y: Math.random() * canvas.clientHeight,
      tx: target.x,
      ty: target.y,
      size: Math.random() * 1.8 + 0.7,
      delay: Math.random() * 700,
      alpha: 0.4 + Math.random() * 0.6,
      speed: 0.045 + Math.random() * 0.055
    }));

    startTime = performance.now();
    forming = true;
    card.classList.add("is-forming");

    cancelAnimationFrame(animationFrame);
    animate();
  }

  function animate(now = performance.now()) {
    const elapsed = now - startTime;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    ctx.clearRect(0, 0, width, height);

    particles.forEach(p => {
      if (elapsed > p.delay) {
        p.x += (p.tx - p.x) * p.speed;
        p.y += (p.ty - p.y) * p.speed;
      }

      const dx = p.tx - p.x;
      const dy = p.ty - p.y;
      const distance = Math.hypot(dx, dy);
      const glow = distance < 8 ? 1 : 0.65;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, ${170 + Math.random() * 65}, 75, ${p.alpha * glow})`;
      ctx.shadowBlur = 9;
      ctx.shadowColor = "#ffc34d";
      ctx.fill();
    });

    ctx.shadowBlur = 0;

    if (elapsed < 3200) {
      animationFrame = requestAnimationFrame(animate);
    } else {
      forming = false;
      card.classList.remove("is-forming");
      animationFrame = requestAnimationFrame(ambientDust);
    }
  }

  function ambientDust() {
    if (!overlay.classList.contains("is-open")) return;

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < 65; i++) {
      const x = (Math.random() * width);
      const y = (Math.random() * height);

      ctx.beginPath();
      ctx.arc(x, y, Math.random() * 1.5, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 195, 90, ${Math.random() * 0.5})`;
      ctx.fill();
    }

    animationFrame = requestAnimationFrame(ambientDust);
  }

  function openCreator() {
    overlay.classList.add("is-open");
    overlay.setAttribute("aria-hidden", "false");

    setTimeout(() => {
      makeParticles();
    }, 300);
  }

  function closeCreator() {
    overlay.classList.remove("is-open");
    overlay.setAttribute("aria-hidden", "true");
    card.classList.remove("is-forming");
    cancelAnimationFrame(animationFrame);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  title.addEventListener("click", () => {
    clicks++;
    clearTimeout(clickTimer);

    if (clicks >= 7) {
      clicks = 0;
      openCreator();
    } else {
      clickTimer = setTimeout(() => clicks = 0, 2000);
    }
  });

  closeButton.addEventListener("click", closeCreator);

  overlay.addEventListener("click", event => {
    if (event.target === overlay) closeCreator();
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeCreator();
  });

  window.addEventListener("resize", () => {
    if (overlay.classList.contains("is-open")) {
      cancelAnimationFrame(animationFrame);
      makeParticles();
    }
  });
});
