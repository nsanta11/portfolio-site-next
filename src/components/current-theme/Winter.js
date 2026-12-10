// components/current-theme/Winter.js
"use client";
import { useEffect, useRef } from "react";
import useDangle from "./useDangle";
import { drawFlake } from "./flake3d";
import "./winter.css";

// Resting pose: tipped slightly so the layers and curls show.
const REST_RX = -14;
const REST_RY = 10;

// Click and drag to spin the flake in 3D; it coasts, then settles back.
function useSpin(ref, design) {
  useEffect(() => {
    const el = ref.current;
    const canvas = el && el.querySelector("canvas");
    if (!canvas) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let ry = REST_RY, rx = REST_RX, vy = 0, vx = 0;
    let dragging = false, lastX = 0, lastY = 0, frame = 0;

    const homeY = () => Math.round((ry - REST_RY) / 360) * 360 + REST_RY;
    const render = () => drawFlake(canvas, design, rx, ry);
    const tick = () => {
      if (!dragging) {
        vy = (vy + (homeY() - ry) * 0.004) * 0.95;
        vx = (vx + (REST_RX - rx) * 0.01) * 0.92;
        ry += vy;
        rx += vx;
      }
      render();
      const moving =
        dragging ||
        Math.abs(vy) + Math.abs(vx) > 0.02 ||
        Math.abs(homeY() - ry) + Math.abs(REST_RX - rx) > 0.1;
      frame = moving ? requestAnimationFrame(tick) : 0;
    };
    const kick = () => { if (!frame) frame = requestAnimationFrame(tick); };

    const onDown = (e) => {
      dragging = true;
      lastX = e.clientX; lastY = e.clientY;
      vy = vx = 0;
      el.setPointerCapture(e.pointerId);
      el.classList.add("is-dragging");
      kick();
    };
    const onMove = (e) => {
      if (!dragging) return;
      vy = (e.clientX - lastX) * 1.1;
      vx = -(e.clientY - lastY) * 1.1;
      lastX = e.clientX; lastY = e.clientY;
      ry += vy;
      rx += vx;
      kick();
    };
    const onUp = (e) => {
      if (!dragging) return;
      dragging = false;
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
      el.classList.remove("is-dragging");
      if (reduce) { vy = vx = 0; }
      kick();
    };
    render();
    window.addEventListener("resize", render);
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("resize", render);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      cancelAnimationFrame(frame);
    };
  }, [ref, design]);
}

// One flake hanging from the top on its own thread.
function HangingFlake({ design, className, drop }) {
  const flakeRef = useRef(null);
  const threadRef = useRef(null);
  useDangle(flakeRef, threadRef, drop);
  useSpin(flakeRef, design);

  return (
    <>
      <span className={`theme-flake__thread ${className}`} ref={threadRef}></span>
      <div className={`theme-flake ${className}`} ref={flakeRef}>
        <div className="theme-flake__swing">
          <canvas className="theme-flake__canvas" />
        </div>
      </div>
    </>
  );
}

export default function Winter() {
  return (
    <div className="theme-winter" aria-hidden="true">
      <div className="theme-flake-clip">
        <HangingFlake design="bloom" className="theme-flake--a" drop={{ maxDrop: 260, dropPerScroll: 0.2 }} />
        <HangingFlake design="fern" className="theme-flake--b" drop={{ maxDrop: 180, dropPerScroll: 0.12 }} />
        <HangingFlake design="star" className="theme-flake--c" drop={{ maxDrop: 340, dropPerScroll: 0.28 }} />
      </div>
    </div>
  );
}
