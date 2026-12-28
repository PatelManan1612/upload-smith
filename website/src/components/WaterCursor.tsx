"use client";

import { useEffect, useRef } from "react";
import { createWaterSurfaceRenderer } from "./WaterSurfaceRenderer";

export default function WaterCursor() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d", { alpha: true });
    if (!canvas || !context) return;
    let surface = createWaterSurfaceRenderer();
    if (surface) {
      surface.canvas.setAttribute("aria-hidden", "true");
      canvas.parentElement?.appendChild(surface.canvas);
      canvas.style.display = "none";
    }

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let columns = 0;
    let rows = 0;
    let current = new Float32Array(0);
    let previous = new Float32Array(0);
    let pixels: ImageData;
    let lightTexture = new Uint8Array(0);
    let frame = 0;
    let lastFrame = 0;
    let lastRender = 0;
    let lastImpact = 0;
    let lastX = -1000;
    let lastY = -1000;
    let sampleX = 0;
    let sampleY = 0;
    let sampleTime = 0;
    let speed = 0;
    let nextGust = 0;
    let accumulator = 0;

    const clear = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      lastFrame = 0;
      lastRender = 0;
      lastImpact = 0;
      lastX = lastY = -1000;
      sampleTime = 0;
      speed = 0;
      nextGust = 0;
      accumulator = 0;
      current.fill(0);
      previous.fill(0);
      context.clearRect(0, 0, columns, rows);
      surface?.clear();
    };

    const resize = () => {
      clear();
      const cellSize = Math.max(5, Math.ceil(Math.sqrt(window.innerWidth * window.innerHeight / 160000)));
      columns = Math.max(3, Math.ceil(window.innerWidth / cellSize));
      rows = Math.max(3, Math.ceil(window.innerHeight / cellSize));
      canvas.width = columns;
      canvas.height = rows;
      current = new Float32Array(columns * rows);
      previous = new Float32Array(columns * rows);
      pixels = context.createImageData(columns, rows);
      lightTexture = new Uint8Array(columns * rows * 4);
      // Encode zero light in the unused border cells as well.
      for (let i = 0; i < lightTexture.length; i += 4) {
        lightTexture[i] = 128;
        lightTexture[i + 3] = 255;
      }
      surface?.resize(window.innerWidth, window.innerHeight);
      if (!preference.matches && !document.hidden) frame = requestAnimationFrame(draw);
    };

    const disturb = (clientX: number, clientY: number, strength: number, radius: number) => {
      const cx = clientX / window.innerWidth * columns;
      const cy = clientY / window.innerHeight * rows;
      for (let y = Math.max(1, Math.floor(cy - radius)); y < Math.min(rows - 1, cy + radius); y++) {
        for (let x = Math.max(1, Math.floor(cx - radius)); x < Math.min(columns - 1, cx + radius); x++) {
          const distance = ((x - cx) ** 2 + (y - cy) ** 2) / (radius * radius);
          if (distance < 1) current[y * columns + x] += strength * (1 - distance) ** 3;
        }
      }
      lastImpact = performance.now();
    };

    const step = () => {
      for (let y = 1; y < rows - 1; y++) {
        for (let x = 1; x < columns - 1; x++) {
          const i = y * columns + x;
          const average = (current[i - 1] + current[i + 1] + current[i - columns] + current[i + columns]) * 0.25;
          const edge = Math.min(1, Math.min(x, y, columns - 1 - x, rows - 1 - y) / 12);
          previous[i] = (2 * average - previous[i]) * 0.987 * edge;
        }
      }
      const swap = current;
      current = previous;
      previous = swap;
    };

    const render = (now: number) => {
      const data = pixels.data;
      data.fill(0);
      const age = lastImpact ? now - lastImpact : 0;
      const fade = Math.min(1, Math.max(0, (age - 1500) / 1800));
      const disturbance = 1 - fade * fade * (3 - 2 * fade);
      for (let y = 1; y < rows - 1; y++) {
        for (let x = 1; x < columns - 1; x++) {
          const i = y * columns + x;
          const dx = (current[i - 1] - current[i + 1]) * 3;
          const dy = (current[i - columns] - current[i + columns]) * 3;
          const light = (dx * 0.55 - dy * 0.83) * disturbance;
          if (surface) {
            const encoded = Math.round((Math.max(-4, Math.min(4, light)) + 4) / 8 * 65535);
            lightTexture[i * 4] = encoded >> 8;
            lightTexture[i * 4 + 1] = encoded & 255;
            continue;
          }
          const glint = Math.max(0, light) ** 1.5;
          const shadow = Math.max(0, -light);
          const alpha = Math.min(0.32, glint * 0.42 + shadow * 0.15);
          const p = i * 4;
          data[p] = light > 0 ? 216 : 5;
          data[p + 1] = light > 0 ? 246 : 9;
          data[p + 2] = light > 0 ? 170 : 3;
          data[p + 3] = Math.round(alpha * 255);
        }
      }
      if (surface) {
        if (surface.draw(lightTexture, columns, rows)) return;
        surface.dispose();
        surface.canvas.remove();
        surface = null;
        canvas.style.display = "";
      }
      context.putImageData(pixels, 0, 0);
    };

    const draw = (now: number) => {
      frame = 0;
      if (preference.matches || document.hidden) return;
      const elapsed = lastFrame ? Math.min(50, now - lastFrame) : 16.7;
      lastFrame = now;
      if (!nextGust || now >= nextGust) {
        const originX = Math.random() * window.innerWidth;
        const originY = Math.random() * window.innerHeight;
        const force = 0.15 + Math.random() ** 2 * 0.5;
        const pulses = 1 + Math.floor(Math.random() * 3);
        for (let i = 0; i < pulses; i++) {
          const x = originX + i * (15 + Math.random() * 25);
          const y = originY + (Math.random() - 0.5) * 28 + i * 5;
          disturb(x, y, force * (0.55 + Math.random() * 0.45), 4 + Math.random() * 5);
        }
        nextGust = now + 350 + Math.random() * 1050;
      }
      if (lastImpact && now - lastImpact < 3300) {
        accumulator += elapsed;
        while (accumulator >= 16.7) {
          step();
          accumulator -= 16.7;
        }
      } else if (lastImpact) {
        current.fill(0);
        previous.fill(0);
        lastImpact = 0;
        accumulator = 0;
      }
      if (!lastRender || now - lastRender >= 32) {
        render(now);
        lastRender = now;
      }
      frame = requestAnimationFrame(draw);
    };

    const move = (event: PointerEvent) => {
      if (preference.matches || event.pointerType === "touch") return;
      const x = event.clientX;
      const y = event.clientY;
      const now = performance.now();
      if (!sampleTime || now - sampleTime > 140) {
        speed = 0;
        lastX = sampleX = x;
        lastY = sampleY = y;
        sampleTime = now;
        disturb(x, y, 0.1, 4);
        return;
      }
      const elapsed = Math.max(4, now - sampleTime);
      const measuredSpeed = Math.min(3, Math.hypot(x - sampleX, y - sampleY) / elapsed);
      speed += (measuredSpeed - speed) * (1 - Math.exp(-elapsed / 55));
      sampleX = x;
      sampleY = y;
      sampleTime = now;
      const distance = Math.hypot(x - lastX, y - lastY);
      const spacing = 12;
      const count = Math.min(16, Math.floor(distance / spacing));
      if (!count) return;
      const force = 1 - Math.exp(-speed * 1.5);
      const strength = 0.1 + force * 0.48;
      const radius = 4 + force * 4;
      const startX = lastX;
      const startY = lastY;
      for (let i = 1; i <= count; i++) {
        const fraction = i * spacing / distance;
        lastX = startX + (x - startX) * fraction;
        lastY = startY + (y - startY) * fraction;
        disturb(lastX, lastY, strength, radius);
      }
    };
    const press = (event: PointerEvent) => {
      if (!preference.matches && event.pointerType !== "touch") {
        disturb(event.clientX, event.clientY, 1, 8);
      }
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", press, { passive: true });
    document.addEventListener("visibilitychange", resize);
    preference.addEventListener("change", resize);
    return () => {
      clear();
      surface?.dispose();
      surface?.canvas.remove();
      canvas.style.display = "";
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", press);
      document.removeEventListener("visibilitychange", resize);
      preference.removeEventListener("change", resize);
    };
  }, []);

  return <div className="water-cursor" aria-hidden="true"><canvas ref={canvasRef} /></div>;
}
