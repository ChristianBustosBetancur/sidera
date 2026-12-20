"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { Mode, SpatialConfig, mountSpatial } from "./spatial-engine.mjs";
import styles from "./sidera-spatial.module.css";

const slideCount = 6;

export function SideraSpatial({ completed, inProgress, total, playing, onToggle }: Pick<SpatialConfig, "completed" | "inProgress" | "total" | "playing"> & {
  onToggle: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<ReturnType<typeof mountSpatial> | null>(null);
  const [modes, setModes] = useState<readonly Mode[]>([]);
  const [index, setIndex] = useState(0);
  const ready = modes.length > 0;
  const [unavailable, setUnavailable] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const instructionsId = useId();
  const config = useRef({ completed, inProgress, total, playing });

  useEffect(() => {
    config.current = { completed, inProgress, total, playing };
    engine.current?.update(config.current);
  }, [completed, inProgress, total, playing]);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let active = true;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncPreference = () => setReducedMotion(media.matches);
    const load = () => {
      syncPreference();
      void import("./spatial-engine.mjs").then(({ mountSpatial, MODES }) => {
        if (!active) return;
        engine.current = mountSpatial(element, {
          ...config.current, mode: "helix", autoCycle: true, interval: 5000,
          onModeChange: (_mode, position) => setIndex(position),
        });
        setModes(MODES);
      }).catch(() => { if (active) setUnavailable(true); });
    };
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      observer?.disconnect();
      load();
    });
    if (observer) observer.observe(element);
    else load();
    media.addEventListener("change", syncPreference);
    return () => {
      active = false;
      observer?.disconnect();
      media.removeEventListener("change", syncPreference);
      engine.current?.destroy();
      engine.current = null;
    };
  }, []);

  const choose = (position: number) => {
    const mode = modes[(position + slideCount) % slideCount];
    if (mode) engine.current?.update({ mode });
  };
  return <figure className={`${styles.scene} sm-hero-figure`} aria-label="Escultura del progreso académico">
    {!unavailable && <canvas ref={canvas} className={styles.canvas} tabIndex={ready ? 0 : -1} role="img"
      aria-label="Progreso en bloques tridimensionales" aria-describedby={instructionsId} />}
    <figcaption className={`${styles.caption} sm-hero-caption`}>
      <div className={`${styles.legend} sm-hero-key`} aria-label="Estados del progreso">
        <span data-state="completed">Completados</span>
        <span data-state="in-progress">En curso</span>
        <span data-state="pending">Pendientes</span>
      </div>
      <div className={`${styles.toolbar} sm-carousel`}>
        {!unavailable && <div className={styles.carousel} role="group" aria-label="Esculturas del progreso">
          <button type="button" className={styles.arrow} aria-label="Escultura anterior"
            disabled={!ready} onClick={() => choose(index - 1)}>‹</button>
          <div className={styles.dots}>
            {Array.from({ length: slideCount }, (_, position) => <button key={position} type="button"
              aria-label={`Escultura ${position + 1} de ${slideCount}`} aria-pressed={index === position}
              disabled={!ready} onClick={() => choose(position)} />)}
          </div>
          <button type="button" className={styles.arrow} aria-label="Escultura siguiente"
            disabled={!ready} onClick={() => choose(index + 1)}>›</button>
        </div>}
        <button type="button" className={`${styles.motion} sm-motion`} disabled={reducedMotion}
          aria-label={reducedMotion ? "Movimiento reducido" : playing ? "Pausar animaciones" : "Reanudar animaciones"}
          onClick={onToggle}>{reducedMotion ? "Movimiento reducido" : playing ? "Pausar animaciones" : "Reanudar animaciones"}</button>
      </div>
      {!unavailable && <p id={instructionsId} className={styles.hint}>Arrastra o usa las flechas para rotar.</p>}
    </figcaption>
  </figure>;
}
