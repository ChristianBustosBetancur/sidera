"use client";

import { useEffect, useRef, useState } from "react";
import type { CatalogRuntime } from "./runtime.mjs";
import styles from "../course-object.module.css";

let shared: CatalogRuntime | undefined;
let subscribers = 0;
let playing = true;
let nearby: IntersectionObserver | undefined;
const pending = new Map<Element, () => void>();

export function setCatalogMotion(value: boolean) {
  playing = value;
  shared?.setPlaying(value);
}

function observeNearby(canvas: HTMLCanvasElement, load: () => void) {
  if (typeof IntersectionObserver === "undefined") {
    load();
    return () => {};
  }
  function stop() {
    pending.delete(canvas);
    nearby?.unobserve(canvas);
    if (pending.size === 0) {
      nearby?.disconnect();
      nearby = undefined;
    }
  }
  nearby ??= new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) pending.get(entry.target)?.();
    }
  }, { rootMargin: "140px" });
  pending.set(canvas, () => { stop(); load(); });
  nearby.observe(canvas);
  return stop;
}

export function CatalogObject({ code, fallback }: { code: string; fallback?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let active = true;
    let release: (() => void) | undefined;
    const stop = observeNearby(element, () => {
      void import("./runtime.mjs").then(({ createCatalogRuntime }) => {
        if (!active) return;
        const runtime = shared ?? (shared = createCatalogRuntime({ playing }));
        try {
          const mounted = runtime.mount(element, { code });
          subscribers++;
          release = () => {
            mounted.destroy();
            if (--subscribers === 0) {
              runtime.destroy();
              shared = undefined;
            }
          };
          setReady(true);
        } catch {
          if (subscribers === 0) {
            runtime.destroy();
            shared = undefined;
          }
        }
      }).catch(() => { /* El motivo estático sigue disponible. */ });
    });
    return () => {
      active = false;
      stop();
      release?.();
    };
  }, [code]);

  return <div className={styles.stage} data-catalog-scene={code}>
    <canvas ref={canvas} className={styles.canvas} data-ready={ready} aria-hidden={!ready} />
    {!ready && fallback && <span className={styles.fallback} aria-hidden="true">{fallback}</span>}
  </div>;
}
