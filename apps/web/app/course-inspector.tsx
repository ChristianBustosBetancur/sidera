import type { VersionCourse } from "@sidera/curriculum-domain";
import { deriveVersionCourseState, type DerivedCourseState } from "@sidera/curriculum-engine";
import type { Ref } from "react";
import type { CourseEdge } from "../lib/curriculum-graph";
import type { AcademicProgramData } from "../lib/programs";
import { useTrajectory } from "../lib/trajectory";
import { CourseFigure } from "./course-objects/course-figure";
import styles from "./course-inspector.module.css";

export const courseStateLabels: Record<DerivedCourseState, string> = {
  AVAILABLE: "Disponible",
  BLOCKED: "Bloqueada",
  COMPLETED: "Completada",
  IN_PROGRESS: "En curso",
};

export function revealCourseInspector(panel: HTMLElement | null) {
  if (!panel) return;
  const chrome = document.querySelector("[data-sticky-chrome]")?.getBoundingClientRect().height ?? 0;
  window.scrollBy(0, panel.getBoundingClientRect().top - chrome - 8);
  panel.focus({ preventScroll: true });
}

export function CourseInspector({
  data, course, state, edges, titleId, panelRef, onClose, blockUnavailableMarks = false,
}: {
  data: AcademicProgramData;
  course: VersionCourse;
  state: DerivedCourseState;
  edges: readonly CourseEdge[];
  titleId: string;
  panelRef: Ref<HTMLElement>;
  onClose: () => void;
  blockUnavailableMarks?: boolean;
}) {
  const { markCourse, trajectory, evaluationContext } = useTrajectory();
  const name = data.coursesById.get(course.courseId)?.name ?? course.academicCode;
  const grouping = data.groupingsById.get(course.groupingId);
  const requirements = course.requirements ? data.requirementLines(course.requirements) : [];
  const derived = state === "BLOCKED"
    ? deriveVersionCourseState(course.id, evaluationContext, trajectory)
    : undefined;
  const reasons = derived?.state === "BLOCKED" && derived.eligibility.requirementEvaluation
    ? data.blockingReasons(derived.eligibility.requirementEvaluation)
    : [];
  const dependents = [...new Set(edges.filter((edge) => edge.sourceId === course.id).map((edge) => edge.targetId))]
    .flatMap((id) => {
      const target = data.versionCoursesById.get(id);
      const subject = target && data.coursesById.get(target.courseId);
      return subject ? [{ id, name: subject.name }] : [];
    });
  const mark = state === "COMPLETED" || state === "IN_PROGRESS" ? state : "UNMARKED";

  return (
    <section className={styles.inspector} aria-labelledby={titleId} tabIndex={-1} ref={panelRef}>
      <div className={styles.figure}>
        <CourseFigure code={course.academicCode} />
      </div>
      <header className={styles.heading}>
        <p className={styles.code}>{course.academicCode}</p>
        <h2 id={titleId}>{name}</h2>
        <p>{course.credits} créditos · {grouping?.completionRequirement ? "Modalidad de grado" : course.mandatory ? "Obligatoria" : "Electiva"}</p>
        <p>{grouping?.name}</p>
        <p className={styles.state} data-state={state}>{courseStateLabels[state]}</p>
      </header>
      <button type="button" className={styles.close} onClick={onClose} aria-label="Cerrar ficha">
        <span aria-hidden="true">×</span>
      </button>
      <div className={styles.relations}>
        <section>
          <h3>Requisitos y correquisitos</h3>
          {requirements.length ? (
            <ul>{requirements.map((line, i) => <li key={i}>{line}</li>)}</ul>
          ) : <p>Sin requisitos.</p>}
          {state === "BLOCKED" && (
            <div className={styles.blocking}>
              <p>Por qué está bloqueada</p>
              {reasons.length ? (
                <ul>{reasons.map((reason, i) => <li key={i}>{reason}</li>)}</ul>
              ) : <p>No cumple los requisitos actuales del plan.</p>}
            </div>
          )}
        </section>
        {dependents.length > 0 && (
          <section>
            <h3>Asignaturas vinculadas</h3>
            <ul className={styles.dependents}>
              {dependents.map((dependent) => <li key={dependent.id}>{dependent.name}</li>)}
            </ul>
          </section>
        )}
      </div>
      <fieldset className={styles.marking}>
        <legend>Registrar avance</legend>
        {(["UNMARKED", "IN_PROGRESS", "COMPLETED"] as const).map((option) => (
          <button
            type="button"
            key={option}
            aria-pressed={mark === option}
            disabled={blockUnavailableMarks && state === "BLOCKED" && option !== "UNMARKED"}
            onClick={() => markCourse(course.id, option)}
          >
            {option === "UNMARKED" ? "Sin marcar" : courseStateLabels[option]}
          </button>
        ))}
      </fieldset>
    </section>
  );
}
