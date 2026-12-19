"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { Mode, SpatialConfig, mountSpatial } from "./spatial-engine.mjs";
import styles from "./sidera-spatial.module.css";

const modes: { id: Mode; label: string }[] = [
  { id: "blocks", label: "Blocks" },
  { id: "exploded", label: "Exploded" },
  { id: "helix", label: "Helix" },
  { id: "wave", label: "Wave" },
];

export function SideraSpatial({ completed, inProgress, total }: Pick<SpatialConfig, "completed" | "inProgress" | "total">) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<ReturnType<typeof mountSpatial> | null>(null);
  const [mode, setMode] = useState<Mode>("blocks");
  const [playing, setPlaying] = useState(true);
  const [ready, setReady] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const instructionsId = useId();
  const config = useRef({ completed, inProgress, total, mode, playing });

  useEffect(() => {
    config.current = { completed, inProgress, total, mode, playing };
    engine.current?.update(config.current);
  }, [completed, inProgress, total, mode, playing]);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let active = true;
    let visible = false;
    let loading = false;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncVisibility = () => engine.current?.update({ visible: visible && !document.hidden });
    const syncPreference = () => setReducedMotion(media.matches);
    const observer = new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting;
      syncVisibility();
      if (!visible || loading) return;
      loading = true;
      syncPreference();
      void import("./spatial-engine.mjs").then(({ mountSpatial }) => {
        if (!active) return;
        engine.current = mountSpatial(element, {
          ...config.current, preset: "playground", visible: visible && !document.hidden,
        });
        setReady(true);
      }).catch(() => { if (active) setUnavailable(true); });
    });
    observer.observe(element);
    document.addEventListener("visibilitychange", syncVisibility);
    media.addEventListener("change", syncPreference);
    return () => {
      active = false;
      observer.disconnect();
      document.removeEventListener("visibilitychange", syncVisibility);
      media.removeEventListener("change", syncPreference);
      engine.current?.destroy();
      engine.current = null;
    };
  }, []);

  if (unavailable) return null;
  return <figure className={styles.scene} aria-label="Escultura del progreso académico">
    <canvas ref={canvas} className={styles.canvas} tabIndex={ready ? 0 : -1} role="img"
      aria-label="Progreso en bloques tridimensionales" aria-describedby={instructionsId} />
    <figcaption className={styles.caption}>
      <div className={styles.legend} aria-label="Estados del progreso">
        <span data-state="completed">Completados</span>
        <span data-state="in-progress">En curso</span>
        <span data-state="pending">Pendientes</span>
      </div>
      <div className={styles.toolbar} role="group" aria-label="Geometría y movimiento">
        {modes.map(option => <button key={option.id} type="button" disabled={!ready}
          aria-pressed={mode === option.id} onClick={() => setMode(option.id)}>{option.label}</button>)}
        <button type="button" className={styles.motion} disabled={!ready || reducedMotion}
          onClick={() => setPlaying(value => !value)}>{playing && !reducedMotion ? "Pausar giro" : "Animar giro"}</button>
      </div>
      <p id={instructionsId} className={styles.hint}>Arrastra o usa las flechas para rotar.</p>
    </figcaption>
  </figure>;
}
