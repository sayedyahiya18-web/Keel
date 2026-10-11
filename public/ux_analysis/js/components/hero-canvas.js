/**
 * Luminous ambient ribbon and particle canvas effect for the hero section,
 * closely matching the ethereal blue/cyan visual artwork from the reference image.
 */

export function initHeroCanvas(canvasEl) {
  if (!canvasEl) return;

  const ctx = canvasEl.getContext('2d');
  let animationFrameId;
  let width, height;
  let time = 0;

  function resize() {
    const rect = canvasEl.getBoundingClientRect();
    width = canvasEl.width = rect.width * (window.devicePixelRatio || 1);
    height = canvasEl.height = rect.height * (window.devicePixelRatio || 1);
    ctx.scale(window.devicePixelRatio || 1, window.devicePixelRatio || 1);
  }

  resize();
  window.addEventListener('resize', resize);

  // Floating ambient glowing particles
  const particles = Array.from({ length: 24 }, () => ({
    x: Math.random(),
    y: Math.random(),
    radius: Math.random() * 2 + 1,
    alpha: Math.random() * 0.6 + 0.2,
    speedX: (Math.random() - 0.5) * 0.0008,
    speedY: (Math.random() - 0.5) * 0.0008
  }));

  function draw() {
    const w = canvasEl.getBoundingClientRect().width;
    const h = canvasEl.getBoundingClientRect().height;
    ctx.clearRect(0, 0, w, h);

    time += 0.012;

    // 1. Draw glowing background radial gradient
    const bgGrad = ctx.createRadialGradient(
      w * 0.6, h * 0.45, 10,
      w * 0.6, h * 0.45, w * 0.55
    );
    bgGrad.addColorStop(0, 'rgba(56, 189, 248, 0.18)');
    bgGrad.addColorStop(0.4, 'rgba(37, 99, 235, 0.12)');
    bgGrad.addColorStop(0.8, 'rgba(99, 102, 241, 0.04)');
    bgGrad.addColorStop(1, 'rgba(6, 9, 14, 0)');

    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. Multi-layer Sine Wave Luminous Ribbon
    const waveCount = 5;
    for (let wave = 0; wave < waveCount; wave++) {
      ctx.beginPath();
      const waveAlpha = (0.28 - wave * 0.04);
      ctx.strokeStyle = wave % 2 === 0
        ? `rgba(56, 189, 248, ${waveAlpha})`
        : `rgba(99, 102, 241, ${waveAlpha * 1.2})`;
      ctx.lineWidth = 1.5 + (wave * 0.6);

      const offset = wave * 0.7 + time;
      const startX = w * 0.1;
      const endX = w * 0.95;

      for (let x = startX; x <= endX; x += 12) {
        const norm = (x - startX) / (endX - startX);
        const envelope = Math.sin(norm * Math.PI); // Pinched at edges, tall in center
        
        const y1 = Math.sin(norm * 4.2 + offset) * (35 * envelope);
        const y2 = Math.cos(norm * 2.8 - offset * 0.8) * (20 * envelope);
        const y = (h * 0.5) + y1 + y2;

        if (x === startX) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
    }

    // 3. Ethereal Swirl Core
    ctx.beginPath();
    const grad = ctx.createLinearGradient(w * 0.3, h * 0.2, w * 0.8, h * 0.8);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.35)');
    grad.addColorStop(0.5, 'rgba(96, 165, 250, 0.25)');
    grad.addColorStop(1, 'rgba(168, 85, 247, 0.15)');

    ctx.fillStyle = grad;
    ctx.ellipse(w * 0.62, h * 0.48, w * 0.18, h * 0.28, Math.sin(time * 0.5) * 0.2, 0, Math.PI * 2);
    ctx.filter = 'blur(18px)';
    ctx.fill();
    ctx.filter = 'none';

    // 4. Floating glowing particles
    for (const p of particles) {
      p.x += p.speedX;
      p.y += p.speedY;
      if (p.x < 0) p.x = 1;
      if (p.x > 1) p.x = 0;
      if (p.y < 0) p.y = 1;
      if (p.y > 1) p.y = 0;

      ctx.beginPath();
      ctx.arc(p.x * w, p.y * h, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(147, 197, 253, ${p.alpha * (0.6 + Math.sin(time * 3 + p.x * 10) * 0.4)})`;
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 8;
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    animationFrameId = requestAnimationFrame(draw);
  }

  draw();

  return () => {
    cancelAnimationFrame(animationFrameId);
    window.removeEventListener('resize', resize);
  };
}
