"use client";

import { planProgressWithFreeChoice } from "../lib/plan-progress";
import { ProgramSelector } from "../lib/program-selector";
import { type ReactNode, useMemo } from "react";
import {
  progressBarPresentation,
} from "../lib/curriculum-data";
import { useTrajectory } from "../lib/trajectory";
import styles from "./plan-context-bar.module.css";

/* Barra de contexto académico del shell. No calcula nada por su cuenta: toda
   la aritmética curricular viene del engine y de los helpers que ya usa la
   Vista Plan, así que no existe una segunda fuente de verdad ni una segunda
   definición de "completado".

   Semántica, que es la que ya trae el engine y NO se altera aquí:
     · `satisfiedCredits`            -> créditos realmente aprobados;
     · `projectedSatisfiedCredits`   -> lo anterior MÁS lo que se aprobaría si
                                        se superara lo que está en curso.
   `satisfiedProgressBarArguments` deriva los créditos en curso como la
   diferencia entre ambos, de modo que lo IN_PROGRESS nunca infla el porcentaje
   principal: se comunica aparte. */
export function PlanContextBar({ mobileBrand }: { mobileBrand: ReactNode }) {
  const { trajectory, program, evaluationContext, freeChoiceEntries } = useTrajectory();
  const snapshot = program.snapshot;

  /* Mismo cálculo y mismas dependencias que la Vista Plan: se rehace solo
     cuando cambia la trayectoria, no en cada render del shell. */
  const presentation = useMemo(() => {
    // La misma fuente que la Vista Plan, Libre Elección estimada incluida:
    // calcularlo aparte era lo que hacía discrepar cabecera y página.
    const plan = planProgressWithFreeChoice(evaluationContext, trajectory, snapshot, freeChoiceEntries);
    const inProgressCredits = Math.max(plan.projectedSatisfiedCredits - plan.satisfiedCredits, 0);
    return {
      ...progressBarPresentation({
        completedCredits: plan.satisfiedCredits,
        requiredCredits: plan.requiredCredits,
        completedRatio: plan.requiredCredits > 0 ? plan.satisfiedCredits / plan.requiredCredits : 0,
        inProgressCredits,
      }),
      completedCredits: plan.satisfiedCredits,
      requiredCredits: plan.requiredCredits,
      inProgressCredits,
    };
  }, [trajectory, program, evaluationContext, freeChoiceEntries]);

  return (
    <section className={`${styles.bar} sm-context`} aria-label="Contexto y progreso del plan">
      <div className="sm-brand-slot" hidden>{mobileBrand}</div>
      <ProgramSelector />
      <details className={`${styles.mobileContext} sm-agreement`}>
        <summary>Acuerdo del plan</summary>
        <p>{snapshot.planVersion.name}</p>
      </details>
      <p className={`${styles.context} sm-plan-context`}>
        <strong>{snapshot.academicProgram.name}</strong>
        <span aria-hidden="true"> · </span>
        <span>{snapshot.planVersion.name}</span>
      </p>

      <div className={`${styles.progress} sm-global`}>
        <p className={`${styles.credits} sm-credits`}>
          <strong>{presentation.completedPercent}%</strong>
          <span>{presentation.completedCredits} / {presentation.requiredCredits} créditos</span>
        </p>
        <div
          className={`${styles.track} sm-progress-track`}
          role="progressbar"
          aria-valuenow={presentation.completedPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={presentation.ariaLabel}
        >
          <span className={`${styles.fill} sm-progress-done`} style={{ width: `${presentation.completedRatio * 100}%` }} />
          {presentation.inProgressCredits > 0 && (
            <span className={styles.projected} style={{ width: `${presentation.inProgressRatio * 100}%` }} />
          )}
        </div>
        <p className={`${styles.progressLabels} sm-progress-labels`}>
          <span>Completados</span>
          {presentation.inProgressCredits > 0 && <strong>{presentation.inProgressCredits} en curso</strong>}
        </p>
      </div>
    </section>
  );
}
