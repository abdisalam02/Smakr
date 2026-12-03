"use client";

import React, { useEffect, useRef } from "react";

interface WinterSnowCanvasProps {
  /** "map" renders bright crystalline flakes with a soft cool edge; "oat" uses subtle frost-slate on light Warm Oat cream. */
  variant?: "map" | "oat";
  /** Pauses rAF loop (e.g., when mobile Feed covers the map). */
  paused?: boolean;
  /** Frame-rate cap for ambient snowfall so map pans & card swipes keep full 60fps headroom. */
  targetFps?: number;
  className?: string;
}

interface Flake {
  x: number;
  y: number;
  size: number;
  speedY: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  angle: number;
  spin: number;
  opacity: number;
}

/**
 * Pre-renders a crisp 6-pointed geometric crystal snowflake onto a tiny offscreen canvas
 * so animation loops only stamp cached bitmaps at 60fps.
 */
function buildCrystalSprite(sizePx: number, variant: "map" | "oat"): HTMLCanvasElement {
  const sprite = document.createElement("canvas");
  const dpr = 2;
  sprite.width = sizePx * dpr;
  sprite.height = sizePx * dpr;
  const ctx = sprite.getContext("2d");
  if (!ctx) return sprite;

  ctx.scale(dpr, dpr);
  const c = sizePx / 2;
  const r = sizePx * 0.42;

  ctx.translate(c, c);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (variant === "map") {
    ctx.shadowColor = "rgba(148, 174, 200, 0.55)";
    ctx.shadowBlur = 3;
    ctx.strokeStyle = "#FFFFFF";
  } else {
    ctx.shadowColor = "rgba(255, 255, 255, 0.65)";
    ctx.shadowBlur = 2;
    ctx.strokeStyle = "rgba(155, 168, 182, 0.72)";
  }

  ctx.lineWidth = Math.max(1.05, sizePx * 0.085);

  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 3);

    // Main spoke
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r);
    ctx.stroke();

    // Outer chevron V-branch
    const b1 = r * 0.62;
    const arm1 = r * 0.28;
    ctx.beginPath();
    ctx.moveTo(-arm1, -(b1 + arm1 * 0.75));
    ctx.lineTo(0, -b1);
    ctx.lineTo(arm1, -(b1 + arm1 * 0.75));
    ctx.stroke();

    // Inner small chevron V-branch (subtle geometric detail matching Nordic map inspo)
    const b2 = r * 0.34;
    const arm2 = r * 0.16;
    ctx.beginPath();
    ctx.moveTo(-arm2, -(b2 + arm2 * 0.75));
    ctx.lineTo(0, -b2);
    ctx.lineTo(arm2, -(b2 + arm2 * 0.75));
    ctx.stroke();

    ctx.restore();
  }

  return sprite;
}

export function WinterSnowCanvas({
  variant = "map",
  paused = false,
  targetFps = 30,
  className = "",
}: WinterSnowCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pausedRef = useRef(paused);
  const fpsRef = useRef(targetFps);
  const scheduleRef = useRef<(() => void) | null>(null);
  const stopRef = useRef<(() => void) | null>(null);
  pausedRef.current = paused;
  fpsRef.current = Math.max(12, Math.min(60, targetFps));

  useEffect(() => {
    if (paused) stopRef.current?.();
    else scheduleRef.current?.();
  }, [paused]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const spriteSm = buildCrystalSprite(20, variant);
    const spriteLg = buildCrystalSprite(32, variant);

    let width = Math.max(1, canvas.clientWidth || window.innerWidth);
    let height = Math.max(1, canvas.clientHeight || window.innerHeight);
    let dpr = width < 640 ? 1 : Math.min(window.devicePixelRatio || 1, 1.25);

    const resize = () => {
      const nextW = Math.max(1, canvas.clientWidth || window.innerWidth);
      const nextH = Math.max(1, canvas.clientHeight || window.innerHeight);
      const nextDpr = nextW < 640 ? 1 : Math.min(window.devicePixelRatio || 1, 1.25);
      const nextCW = Math.round(nextW * nextDpr);
      const nextCH = Math.round(nextH * nextDpr);
      if (canvas.width === nextCW && canvas.height === nextCH && width === nextW && height === nextH && dpr === nextDpr) {
        return;
      }
      dpr = nextDpr;
      width = nextW;
      height = nextH;
      canvas.width = nextCW;
      canvas.height = nextCH;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const flakeCount = width < 640 ? 22 : 30;
    const flakes: Flake[] = Array.from({ length: flakeCount }, (_, i) => {
      // 3 depth/size tiers matching inspo: tiny dust crystals, mid flakes, and a few crisp hero flakes
      const tier = i % 10 === 0 ? 2 : i % 3 === 0 ? 1 : 0;
      const size =
        tier === 2
          ? 16 + Math.random() * 5
          : tier === 1
          ? 10.5 + Math.random() * 3.5
          : 6 + Math.random() * 2.5;
      const speedY = tier === 2 ? 26 + Math.random() * 10 : tier === 1 ? 18 + Math.random() * 8 : 11 + Math.random() * 6;
      const opacity =
        variant === "map"
          ? tier === 2
            ? 0.78
            : tier === 1
            ? 0.68
            : 0.52
          : tier === 2
          ? 0.55
          : tier === 1
          ? 0.45
          : 0.34;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        size,
        speedY,
        swayAmp: 8 + Math.random() * 12,
        swayFreq: 0.55 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.42,
        opacity,
      };
    });

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);
    window.addEventListener("resize", resize);

    let rafId: number | null = null;
    let last = performance.now();

    const step = (now: number) => {
      rafId = null;
      if (pausedRef.current || document.hidden) return;

      const minIntervalMs = 1000 / fpsRef.current;
      const elapsedMs = now - last;
      if (elapsedMs < minIntervalMs) {
        rafId = requestAnimationFrame(step);
        return;
      }

      const dt = Math.min(0.08, elapsedMs / 1000);
      last = now;
      const t = now / 1000;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.speedY * dt;
        f.angle += f.spin * dt;
        if (f.y - f.size > height) {
          f.y = -f.size;
          f.x = Math.random() * width;
        }
        const drawX = f.x + Math.sin(t * f.swayFreq + f.phase) * f.swayAmp;
        const sprite = f.size > 12.5 ? spriteLg : spriteSm;
        const cos = Math.cos(f.angle);
        const sin = Math.sin(f.angle);

        ctx.globalAlpha = f.opacity;
        ctx.setTransform(dpr * cos, dpr * sin, -dpr * sin, dpr * cos, dpr * drawX, dpr * f.y);
        ctx.drawImage(sprite, -f.size * 0.5, -f.size * 0.5, f.size, f.size);
      }
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(step);
    };

    const stop = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const schedule = () => {
      if (rafId !== null || pausedRef.current || document.hidden) return;
      last = performance.now();
      rafId = requestAnimationFrame(step);
    };

    scheduleRef.current = schedule;
    stopRef.current = stop;

    const onVisibility = () => {
      if (document.hidden) stop();
      else schedule();
    };

    document.addEventListener("visibilitychange", onVisibility);
    schedule();

    return () => {
      stop();
      scheduleRef.current = null;
      stopRef.current = null;
      ro?.disconnect();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [variant]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none block w-full h-full ${className}`}
    />
  );
}
