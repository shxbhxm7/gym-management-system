import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

// Rasterize the filaments only when layout changes. CSS moves the finished layer.
function draw(canvas) {
  const { clientWidth: w, clientHeight: h } = canvas;
  if (!w || !h) return;
  const scale = Math.min(devicePixelRatio, 1.5, 2400 / w, 1600 / h);
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.scale(scale, scale);
  ctx.globalCompositeOperation = "lighter";
  for (let band = 0; band < 3; band++) {
    const ink = ctx.createLinearGradient(0, 0, w, 0);
    ["#54781b","#ceff42","#6db825","#ebff9c","#97ee21","#375d29"].forEach((c,i) => ink.addColorStop(i/5, c));
    ctx.strokeStyle = ink;
    for (let i = 0; i < 88; i++) {
      const t = i / 88;
      ctx.beginPath();
      for (let x = 0; x <= 1.005; x += .004) {
        const fold = Math.sin(9*x + band*1.42 - t*1.6);
        const y = .69 - .47*x + .115*band + .14*fold + t*(.25 + .12*Math.cos(12*x+band));
        ctx.lineTo(x*w, y*h);
      }
      ctx.lineWidth = i === 0 ? 1.5 : .62;
      ctx.globalAlpha = (.85*Math.exp(-i/6) + .24*(1-t)) / (1+band*.52);
      ctx.stroke();
      if (!i) {
        for (const width of [6,12,18,25,34,44,56,70,86,104,124]) {
          ctx.globalAlpha = .048 / (1+band) * (1-width/135);
          ctx.lineWidth = width;
          ctx.stroke();
        }
      }
    }
  }
}

export default function Ridges() {
  const ref = useRef(null);
  const { pathname } = useLocation();
  const auth = /\/(login|register|set-password)$/.test(pathname);
  useEffect(() => {
    const canvas = ref.current;
    let frame;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => draw(canvas));
    });
    observer.observe(canvas);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, []);
  return <div aria-hidden="true" className={auth ? "ridges hero" : "ridges"}><canvas ref={ref} /></div>;
}
