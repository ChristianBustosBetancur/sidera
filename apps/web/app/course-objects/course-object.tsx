"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { CourseSceneId, SceneDetail, SceneHandle, SceneRuntime, SceneSpec } from "./course-scenes.mjs";
import styles from "./course-object.module.css";

let runtime: SceneRuntime | null = null;
let subscribers = 0;
let playing = true;

export function setOriginalCourseMotion(value: boolean) {
  playing = value;
  runtime?.setPlaying(value);
}

export function CourseObject({ kind, fallback }: { kind: CourseSceneId; fallback: string | undefined }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const handle = useRef<SceneHandle | null>(null);
  const [detail, setDetail] = useState<SceneDetail | null>(null);
  const [spec, setSpec] = useState<SceneSpec | null>(null);
  const controlId = useId();

  useEffect(() => {
    const target = canvas.current;
    if (!target || typeof ResizeObserver === "undefined") return;
    let active = true;
    let release: (() => void) | undefined;
    const load = () => {
      void import("./course-scenes.mjs").then(({ createCourseSceneRuntime, COURSE_SCENE_SPECS }) => {
        if (!active) return;
        const shared = runtime ?? (runtime = createCourseSceneRuntime({ playing }));
        try {
          const mounted = shared.mount(target, { kind, onChange: setDetail });
          handle.current = mounted;
          subscribers++;
          release = () => {
            mounted.destroy();
            if (--subscribers === 0) {
              shared.destroy();
              runtime = null;
            }
          };
          setSpec(COURSE_SCENE_SPECS[kind]);
        } catch {
          if (subscribers === 0) {
            shared.destroy();
            runtime = null;
          }
        }
      }).catch(() => { /* Se conserva el motivo estático si falla la carga. */ });
    };
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      observer?.disconnect();
      load();
    }, { rootMargin: "140px" });
    if (observer) observer.observe(target);
    else load();
    return () => {
      active = false;
      observer?.disconnect();
      release?.();
      handle.current = null;
    };
  }, [kind]);

  return <div className={styles.object} data-course-scene={kind}>
    <div className={styles.stage}>
      <canvas ref={canvas} className={styles.canvas} data-ready={!!spec}
        role="img" aria-hidden={!spec} aria-label={spec ? `${spec.sub}. ${spec.hint}` : undefined} />
      {!spec && fallback && <span className={styles.fallback} aria-hidden="true">{fallback}</span>}
    </div>
    {kind === "graph-theory" && <p className={styles.route} aria-live="polite">{detail?.route}</p>}
    {spec && <div className={styles.keyboard}>
      <label htmlFor={controlId}>{spec.title} · {spec.label}</label>
      <input id={controlId} type="range" min={spec.min} max={spec.max} step={spec.step}
        value={detail?.value ?? spec.value} aria-valuetext={detail?.displayValue}
        aria-describedby={`${controlId}-result`}
        onChange={event => handle.current?.setValue(Number(event.target.value))} />
      <output id={`${controlId}-result`} htmlFor={controlId}>{detail?.readout}</output>
    </div>}
  </div>;
}
