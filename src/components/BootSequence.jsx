import { useEffect, useRef, useState } from "react";
import "./boot-sequence.css";

/** ALPH4_X3's supplied canvas bloom and three-ring reactor boot screen. */
export default function BootSequence() {
  const introRef = useRef(null);
  const canvasRef = useRef(null);
  const [leaving, setLeaving] = useState(false);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const intro = introRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!intro || !canvas || !ctx) {
      setVisible(false);
      return undefined;
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let raf = 0;
    let alive = true;
    let exitTimer = 0;
    const start = performance.now();

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function draw(now) {
      if (!alive || reducedMotion) return;
      const t = (now - start) / 1000;
      ctx.clearRect(0, 0, w, h);

      // Fine luminous filaments stream inward, then arc around the central bloom.
      const cx = w * .5;
      const cy = h * .47;
      const scale = Math.min(w, h);
      for (let i = 0; i < 76; i++) {
        const seed = i * 2.399963;
        const orbit = scale * (.18 + (i % 19) * .009);
        const angle = seed + t * (.12 + (i % 5) * .012);
        const drift = Math.sin(t * .7 + i * .8) * 7;
        const x = cx + Math.cos(angle) * (orbit + drift);
        const y = cy + Math.sin(angle) * (orbit * .48 + drift);
        const dx = cx - x;
        const dy = cy - y;
        const len = Math.hypot(dx, dy) || 1;
        const tail = 10 + (i % 5) * 4;
        const alpha = .08 + (i % 7) * .018;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + dx / len * tail, y + dy / len * tail);
        ctx.strokeStyle = `rgba(180, 130, 255, ${alpha})`;
        ctx.lineWidth = i % 9 === 0 ? 1.3 : .65;
        ctx.shadowBlur = i % 9 === 0 ? 8 : 2;
        ctx.shadowColor = "rgba(171, 111, 255, .8)";
        ctx.stroke();
      }

      // Restrained concentric lens echoes behind the reactor.
      for (let j = 0; j < 4; j++) {
        const radius = scale * (.19 + j * .035) + Math.sin(t * .8 + j) * 3;
        ctx.beginPath();
        ctx.ellipse(cx, cy, radius, radius * .48, 0, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(151, 99, 220, ${.035 + j * .009})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
      raf = requestAnimationFrame(draw);
    }

    resize();
    window.addEventListener("resize", resize, { passive: true });
    if (!reducedMotion) raf = requestAnimationFrame(draw);

    let loadHandler;
    const pageLoaded = document.readyState === "complete"
      ? Promise.resolve()
      : new Promise((resolve) => {
          loadHandler = resolve;
          window.addEventListener("load", loadHandler, { once: true });
        });
    let resolveMinimum;
    const minimumTime = new Promise((resolve) => { resolveMinimum = resolve; });
    const minimumTimer = window.setTimeout(resolveMinimum, reducedMotion ? 250 : 2900);

    Promise.all([minimumTime, pageLoaded]).then(() => {
      if (!alive) return;
      setLeaving(true);
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      exitTimer = window.setTimeout(() => {
        if (alive) setVisible(false);
      }, 850);
    });

    return () => {
      alive = false;
      if (raf) cancelAnimationFrame(raf);
      window.clearTimeout(minimumTimer);
      window.clearTimeout(exitTimer);
      if (loadHandler) window.removeEventListener("load", loadHandler);
      window.removeEventListener("resize", resize);
    };
  }, []);

  if (!visible) return null;

  return (
    <section
      ref={introRef}
      className={`intro portfolio-boot${leaving ? " leaving" : ""}`}
      aria-label="Loading portfolio"
      role="status"
      aria-live="polite"
    >
      <div className="ambient ambient-a" aria-hidden="true" />
      <div className="ambient ambient-b" aria-hidden="true" />
      <canvas ref={canvasRef} id="bloom" aria-hidden="true" />
      <div className="intro-content">
        <div className="reactor-wrap" aria-hidden="true">
          <div className="reactor-glow" />
          <div className="loader">
            <div className="ring ring-one" />
            <div className="ring ring-two" />
            <div className="ring ring-three" />
            <div className="core" />
          </div>
        </div>
        <div className="word-reveal">BACK <span>ONLINE</span></div>
        <div className="progress-track" aria-hidden="true">
          <span className="progress-fill" />
        </div>
      </div>
    </section>
  );
}
