"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { prefersReducedMotion } from "./motion";

type Props = {
  className?: string;
  /** 0.5–1.5 scale on point count. Keep low on mobile. */
  density?: number;
  /** Point colour — defaults to the brand gold. */
  color?: string;
};

/**
 * Particle / point-cloud fashion silhouette.
 *
 * Design notes:
 *  • Mounts only when scrolled near the viewport (IntersectionObserver),
 *    so it costs nothing until it is actually seen.
 *  • Pauses its render loop whenever it leaves the viewport entirely.
 *  • Point count scales with viewport size and the `density` prop, and is
 *    halved on small screens — this is deliberately lightweight.
 *  • Honours `prefers-reduced-motion` by rendering a single static frame.
 *  • Fully disposes geometry/material/renderer on unmount (no leaks).
 */
export default function ParticleSilhouette({
  className = "",
  density = 1,
  color = "#f5b942",
}: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  // Only boot the WebGL context once the section is close to the viewport.
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => setNear(entries[0]?.isIntersecting ?? false),
      { rootMargin: "400px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || !near) return;

    let renderer: THREE.WebGLRenderer | null = null;
    let raf = 0;
    let disposed = false;
    const reduced = prefersReducedMotion();

    try {
      const width = mount.clientWidth || 1;
      const height = mount.clientHeight || 1;
      const isSmall = width < 640;

      renderer = new THREE.WebGLRenderer({ antialias: !isSmall, alpha: true, powerPreference: "low-power" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height, false);
      renderer.domElement.style.display = "block";
      mount.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
      camera.position.set(0, 0.35, 5.4);

      // ── Silhouette points ────────────────────────────────────────────────
      const base = isSmall ? 2600 : 6000;
      const count = Math.round(base * density);
      const body = buildSilhouette(count);
      const bodyGeo = new THREE.BufferGeometry();
      bodyGeo.setAttribute("position", new THREE.BufferAttribute(body, 3));

      const bodyMat = new THREE.PointsMaterial({
        color: new THREE.Color(color),
        size: isSmall ? 0.035 : 0.028,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const bodyPoints = new THREE.Points(bodyGeo, bodyMat);
      scene.add(bodyPoints);

      // ── Ambient dust ─────────────────────────────────────────────────────
      const dustCount = isSmall ? 220 : 460;
      const dust = new Float32Array(dustCount * 3);
      for (let i = 0; i < dustCount; i++) {
        dust[i * 3] = (Math.random() - 0.5) * 9;
        dust[i * 3 + 1] = (Math.random() - 0.5) * 6;
        dust[i * 3 + 2] = (Math.random() - 0.5) * 5;
      }
      const dustGeo = new THREE.BufferGeometry();
      dustGeo.setAttribute("position", new THREE.BufferAttribute(dust, 3));
      const dustMat = new THREE.PointsMaterial({
        color: new THREE.Color(color),
        size: 0.018,
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const dustPoints = new THREE.Points(dustGeo, dustMat);
      scene.add(dustPoints);

      // ── Interaction ──────────────────────────────────────────────────────
      const pointer = { x: 0, y: 0 };
      const onPointer = (e: PointerEvent) => {
        const r = mount.getBoundingClientRect();
        pointer.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
        pointer.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
      };
      mount.addEventListener("pointermove", onPointer, { passive: true });

      const onResize = () => {
        if (!renderer || disposed) return;
        const w = mount.clientWidth || 1;
        const h = mount.clientHeight || 1;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      };
      window.addEventListener("resize", onResize);

      // ── Render loop ──────────────────────────────────────────────────────
      const clock = new THREE.Clock();
      const render = () => {
        if (disposed || !renderer) return;
        const t = clock.getElapsedTime();

        // Gentle breathing rotation + parallax toward the pointer.
        bodyPoints.rotation.y = Math.sin(t * 0.28) * 0.42 + pointer.x * 0.28;
        bodyPoints.rotation.x = pointer.y * -0.12 + Math.sin(t * 0.21) * 0.03;
        bodyPoints.position.y = Math.sin(t * 0.5) * 0.045;
        bodyMat.opacity = 0.78 + Math.sin(t * 1.1) * 0.14;

        dustPoints.rotation.y = t * 0.035;

        renderer.render(scene, camera);
        raf = requestAnimationFrame(render);
      };

      if (reduced) {
        // One static frame only — no animation loop at all.
        renderer.render(scene, camera);
      } else {
        raf = requestAnimationFrame(render);
      }

      const stop = () => {
        cancelAnimationFrame(raf);
        mount.removeEventListener("pointermove", onPointer);
        window.removeEventListener("resize", onResize);
      };

      // Dispose everything when the component goes away.
      return () => {
        if (disposed) return;
        disposed = true;
        stop();
        bodyGeo.dispose();
        bodyMat.dispose();
        dustGeo.dispose();
        dustMat.dispose();
        renderer?.dispose();
        if (renderer?.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
      };
    } catch {
      // WebGL unavailable (old device / blocked) — the section simply renders
      // its static content with no particle layer. Never break the page.
      renderer?.dispose();
      return;
    }
  }, [near, density, color]);

  return <div ref={mountRef} className={className} aria-hidden="true" />;
}

/**
 * Builds a stylised standing fashion figure as a point cloud.
 * Points are distributed over head, torso, arms and legs with a little
 * surface jitter so it reads as a cloud rather than a solid mesh.
 */
function buildSilhouette(count: number): Float32Array {
  const out = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const pick = Math.random();
    let x = 0;
    let y = 0;
    let z = 0;

    if (pick < 0.13) {
      // Head — slightly squashed sphere.
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      const r = 0.235;
      x = r * Math.sin(ph) * Math.cos(th);
      y = 1.66 + r * Math.cos(ph) * 0.94;
      z = r * Math.sin(ph) * Math.sin(th) * 0.8;
    } else if (pick < 0.19) {
      // Neck.
      const th = Math.random() * Math.PI * 2;
      const r = 0.075;
      x = Math.cos(th) * r;
      y = 1.36 + Math.random() * 0.16;
      z = Math.sin(th) * r;
    } else if (pick < 0.5) {
      // Torso — tapered elliptical shell (waist in, shoulders out).
      const t = Math.random();
      y = 0.32 + t * 1.06;
      const shoulder = Math.pow(t, 1.6);
      const w = 0.235 + shoulder * 0.135 - Math.sin(t * Math.PI) * 0.045;
      const th = Math.random() * Math.PI * 2;
      x = Math.cos(th) * w;
      z = Math.sin(th) * w * 0.56;
    } else if (pick < 0.74) {
      // Arms — hang slightly away from the body.
      const side = Math.random() < 0.5 ? -1 : 1;
      const t = Math.random();
      y = 1.3 - t * 1.12;
      const spread = 0.3 + t * 0.08;
      x = side * (spread + (Math.random() - 0.5) * 0.06);
      z = (Math.random() - 0.5) * 0.11;
      // Slight forward curve at the hand.
      z += Math.sin(t * Math.PI) * 0.05;
    } else {
      // Legs.
      const side = Math.random() < 0.5 ? -1 : 1;
      const t = Math.random();
      y = 0.34 - t * 1.5;
      x = side * (0.125 - t * 0.028) + (Math.random() - 0.5) * 0.05;
      z = (Math.random() - 0.5) * 0.13;
    }

    // Surface jitter so the cloud has texture instead of looking solid.
    x += (Math.random() - 0.5) * 0.03;
    y += (Math.random() - 0.5) * 0.03;
    z += (Math.random() - 0.5) * 0.03;

    out[i * 3] = x;
    out[i * 3 + 1] = y;
    out[i * 3 + 2] = z;
  }

  return out;
}
