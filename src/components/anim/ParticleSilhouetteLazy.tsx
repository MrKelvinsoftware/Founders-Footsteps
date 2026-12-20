"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { prefersReducedMotion } from "./motion";

/**
 * Deferred loader for the WebGL particle silhouette.
 *
 * WHY THIS EXISTS
 * The silhouette is the only consumer of three.js on the site. It used to be
 * imported statically by the homepage, which pulled the whole three.js runtime
 * (~571 KB raw / ~140 KB gzip) into the homepage's first-load bundle — the
 * single largest chunk the app ships. Every visitor paid for it, including the
 * large share on mobile data in Accra, even though the layer only becomes
 * visible partway down the page.
 *
 * This wrapper keeps the same visual result but inverts the cost:
 *   1. Renders a cheap, CSS-only gradient placeholder that reserves the exact
 *      height, so the layout never shifts when the canvas mounts.
 *   2. Watches the viewport and only *then* fetches the three.js chunk.
 *   3. Skips the fetch entirely for reduced-motion users and for devices that
 *      report no WebGL support, who would only ever see a static frame.
 */

const Heavy = dynamic(() => import("./ParticleSilhouette"), {
  ssr: false,
  // Reserve space while the chunk streams in so nothing jumps.
  loading: () => <div className="h-full w-full" />,
});

export default function ParticleSilhouetteLazy({
  className = "",
  density = 1,
  color = "#DCCBB5",
}: {
  className?: string;
  /** 0.5–1.5 scale on point count. Keep low on mobile. */
  density?: number;
  /** Point colour — defaults to the brand gold. */
  color?: string;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    // Reduced-motion users never see the animation, so never download it.
    if (prefersReducedMotion()) return;

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setNear(true);
          io.disconnect();
        }
      },
      // Fetch slightly before the section scrolls into view so the canvas is
      // ready by the time it is on screen.
      { rootMargin: "600px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // WebGL capability probe — cheap, synchronous, and avoids shipping a
  // 571 KB runtime to devices that cannot run it at all.
  const canWebGL =
    typeof window !== "undefined" &&
    (() => {
      try {
        const c = document.createElement("canvas");
        return Boolean(
          c.getContext("webgl") || c.getContext("experimental-webgl"),
        );
      } catch {
        return false;
      }
    })();

  return (
    <div
      ref={mountRef}
      className={`relative overflow-hidden ${className}`}
      aria-hidden="true"
    >
      {/* Placeholder: reserves layout height and hints at the final look. */}
      {!near && (
        <div
          className="h-full w-full"
          style={{
            background:
              "radial-gradient(ellipse at 50% 45%, rgba(220,203,181,0.20) 0%, rgba(220,203,181,0.06) 45%, transparent 72%)",
          }}
        />
      )}
      {near && canWebGL && <Heavy className="h-full w-full" density={density} color={color} />}
    </div>
  );
}
