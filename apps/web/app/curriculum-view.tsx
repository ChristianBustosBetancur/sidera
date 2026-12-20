"use client";

import type {
  Component,
  Grouping,
  GroupingId,
  VersionCourse,
  VersionCourseId,
} from "@sidera/curriculum-domain";
import {
  calculateFreeChoiceProgress,
  type ComponentCreditProgress,
  deriveVersionCourseState,
  type DerivedCourseState,
  evaluateVersionCourseEligibility,
  type GroupingCreditProgress,
  type StudentTrajectory,
} from "@sidera/curriculum-engine";
import { historicalComputing, programs, type AcademicProgramData } from "../lib/programs";
import { useEffect, useId, useMemo, useState } from "react";
import { draftOf, emptyDraft, validateDraft, type FreeChoiceDraft } from "../lib/free-choice-entries";
import {
  courseStateCounts,
  type CourseStateCounts,
  type PlanProgressProjection,
  planVersionStatus,
  planProgressProjection,
  progressBarPresentation,
  progressStageClass,
  satisfiedProgressBarArguments,
} from "../lib/curriculum-data";
import { type Mark, useTrajectory } from "../lib/trajectory";
import { requirementShortfall } from "../lib/sync-notice";
import { isSimulatedProgram, marksAreAvailable } from "../lib/dual-roles";
import { electivesFullNote, freeChoiceOrigins, groupingElectiveStates, originNote, surplusNote, type GroupingElectiveState } from "../lib/elective-surplus";
import { planProgressWithFreeChoice } from "../lib/plan-progress";
import styles from "./curriculum-view.module.css";
import { useDisplayMode } from "../lib/display-mode";
import { SideraSpatial } from "./plan-spatial/sidera-spatial";
import { setOriginalCourseMotion } from "./course-objects/course-object";
import { setCatalogMotion } from "./course-objects/catalog/catalog-object";
import { CourseFigure } from "./course-objects/course-figure";
import editorial from "./editorial-view.module.css";

const courseMotifs: Readonly<Record<string, string>> = {
  "1000004-M": "dy⁄dx",
  "1000005-M": "∫ f(x) dx",
  "1000006-M": "∇ f",
  "1000008-M": "x · y · z",
  "1000003-M": "Ax = b",
  "1000007-M": "y′ + py",
  "3010334": "ℕ ⊂ ℤ",
  "3010390": "p ⇒ q",
  "3010435": "f(x) { }",
  "3007741": "[ a, b, c ]",
  "3006934": "P(A ∩ B)",
  "3006929": "μ ± σ",
  "3006918": "ŷ = a + bx",
  "3010393": "Σ*",
  "3010392": "O(n log n)",
  "3011475": "𝔼[X]",
  "3006886": "xₙ₊₁",
  "3010391": "ℝ³",
  "3006993": "G × H",
  "3006994": "ε → 0",
  "3006900": "A … G",
};

function CollapseChevron() {
  return <svg className={styles.componentChevron} viewBox="0 0 20 20"
    fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <path d="M5.5 8 10 12.5 14.5 8" />
  </svg>;
}

function createCurriculumView(data: AcademicProgramData) {
const { snapshot, coursesById, courseReference, blockingReasons, requirementLines, unmodeledComponentsNote } = data;
const groupingsByComponentId = new Map(
  snapshot.components.map((component) => [
    component.id,
    snapshot.groupings.filter(
      (grouping) => grouping.componentId === component.id,
    ),
  ]),
);
const versionCoursesByGroupingId = new Map(
  snapshot.groupings.map((grouping) => [
    grouping.id,
    snapshot.versionCourses.filter(
      (versionCourse) => versionCourse.groupingId === grouping.id,
    ),
  ]),
);
const stateLabels: Record<DerivedCourseState, string> = {
  AVAILABLE: "Disponible",
  BLOCKED: "Bloqueada",
  COMPLETED: "Completada",
  IN_PROGRESS: "En curso",
};

function ProgressBar({
  completedCredits,
  requiredCredits,
  completedRatio,
  inProgressCredits,
  projection,
  counts,
}: {
  completedCredits: number;
  requiredCredits: number;
  completedRatio: number;
  inProgressCredits: number;
  projection?: PlanProgressProjection;
  counts?: CourseStateCounts;
}) {
  const presentation = progressBarPresentation({
    completedCredits,
    requiredCredits,
    completedRatio,
    inProgressCredits,
  });
  const stageClass = styles[progressStageClass(presentation.completedPercent)];

  return (
    <div className={styles.progressBar}>
      <div className={styles.progressText}>
        <strong>{presentation.completedText}</strong>
        {presentation.inProgressText ? (
          <span>{presentation.inProgressText}</span>
        ) : null}
      </div>
      <div
        className={`${styles.progressTrack} ${stageClass}`}
        role="img"
        aria-label={
          projection
            ? `${presentation.ariaLabel}. ${projection.ariaLabel}`
            : presentation.ariaLabel
        }
      >
        {/* Permanecen montados para interpolar también desde/hasta cero. Un
            segmento vacío no ocupa ancho ni conserva un resplandor visible. */}
        <span
          className={styles.progressCompleted}
          data-empty={presentation.completedRatio === 0}
          aria-hidden="true"
          style={{ width: `${presentation.completedRatio * 100}%` }}
        />
        <span
          className={styles.progressInProgress}
          aria-hidden="true"
          style={{ width: `${presentation.inProgressRatio * 100}%` }}
        />
        {projection ? (
          <span
            className={styles.progressProjectionMarker}
            style={{ left: `${projection.markerRatio * 100}%` }}
            aria-hidden="true"
          />
        ) : null}
      </div>
      {projection ? (
        <p className={styles.progressProjection}>{projection.text}</p>
      ) : null}
      {counts ? <p className={styles.progressCounts}>{counts.text}</p> : null}
    </div>
  );
}

function CourseCard({
  versionCourse,
  state,
  trajectory,
  onMark,
}: {
  versionCourse: VersionCourse;
  state: DerivedCourseState;
  trajectory: StudentTrajectory;
  onMark: (mark: Mark) => void;
}) {
  const { evaluationContext, records, program } = useTrajectory();
  const course = coursesById.get(versionCourse.courseId);
  const requirementText = versionCourse.requirements
    ? requirementLines(versionCourse.requirements)
    : [];
  const currentMark: Mark =
    state === "COMPLETED" || state === "IN_PROGRESS" ? state : "UNMARKED";
  const blocked = state === "BLOCKED";
  const derivedState = blocked
    ? deriveVersionCourseState(versionCourse.id, evaluationContext, trajectory)
    : undefined;
  const blockedReasonText =
    derivedState?.state === "BLOCKED" &&
    derivedState.eligibility.requirementEvaluation
      ? blockingReasons(derivedState.eligibility.requirementEvaluation)
      : [];
  /* En un plan simulado la matrícula es real en la carrera de origen: aquí no
     se retira, se advierte. El aviso vive en la tarjeta para que se vea al
     consultar la asignatura, no solo al momento de marcarla. */
  const simulated = isSimulatedProgram(records, program.id);
  const preservedEligibility =
    simulated && currentMark !== "UNMARKED"
      ? evaluateVersionCourseEligibility(versionCourse.id, evaluationContext, trajectory)
      : undefined;
  const preservedShortfall =
    preservedEligibility && !preservedEligibility.satisfied &&
    preservedEligibility.requirementEvaluation
      ? requirementShortfall(blockingReasons(preservedEligibility.requirementEvaluation))
      : undefined;
  /* Un hecho compartido se decide en la carrera de origen, así que su tarjeta
     nunca queda sin acciones: aunque este plan lo considere bloqueado, el
     estudiante tiene que poder corregirlo desde cualquiera de los dos. */
  const marksAvailable = marksAreAvailable(records, versionCourse.courseId, blocked);
  const code = versionCourse.academicCode;
  const motif = courseMotifs[code];
  const statusBadge = <span className={styles.stateBadge} data-state={state}>{stateLabels[state]}</span>;

  return (
    <article data-grouping={versionCourse.groupingId} data-state={state} className={`${styles.courseCard} sm-course`}>
      <div className={`${styles.courseHeader} sm-course-info`}>
        <div className={styles.courseTitle}>
          <span className={styles.code}>{code}</span>
          <h5>{course?.name ?? "Materia sin nombre"}</h5>
          <p className={styles.courseFacts}>
            {versionCourse.credits} créditos
            {" · "}
            {data.groupingsById.get(versionCourse.groupingId)?.completionRequirement ? "Modalidad de grado · elegir una" : versionCourse.mandatory ? "Obligatoria" : "Electiva"}
          </p>
          <span className="sm-card-state" hidden>{statusBadge}</span>
        </div>
      </div>
      <div className={`${styles.courseFigure} sm-course-figure`} data-course-visual={code}>
        <CourseFigure code={code} fallback={motif} />
        <span className="sm-desktop-state">{statusBadge}</span>
      </div>

      {requirementText.length > 0 ? (
        <ul className={`${styles.requirements} sm-requisite`}>
          {requirementText.map((line, index) => (
            <li key={`${line}-${index}`}>{line}</li>
          ))}
        </ul>
      ) : (
        <p className={`${styles.noRequirements} sm-requisite`}>Sin prerrequisitos ni correquisitos.</p>
      )}

      {preservedShortfall ? (
        <p className={styles.simulatedWarning} role="note">
          {preservedShortfall} · Se mantiene {currentMark === "IN_PROGRESS" ? "«En curso»" : "«Completada»"} porque {program.label} es un plan simulado.
        </p>
      ) : null}

      {blocked ? (
        <section className={styles.blockingReasons}>
          <h6>Por qué está bloqueada</h6>
          {blockedReasonText.length > 0 ? (
            <ul>
              {blockedReasonText.map((reason, index) => (
                <li key={`${reason}-${index}`}>{reason}</li>
              ))}
            </ul>
          ) : (
            <p>No cumple los requisitos actuales del plan</p>
          )}
        </section>
      ) : null}

      <div
        className={`${styles.actions} sm-actions`}
        role="group"
        aria-label={`Trayectoria para ${course?.name ?? versionCourse.academicCode}`}
      >
        <button
          type="button"
          className={currentMark === "UNMARKED" ? styles.selectedAction : undefined}
          aria-pressed={currentMark === "UNMARKED"}
          onClick={() => onMark("UNMARKED")}
        >
          Sin marcar
        </button>
        <button
          type="button"
          className={currentMark === "IN_PROGRESS" ? styles.selectedAction : undefined}
          aria-pressed={currentMark === "IN_PROGRESS"}
          disabled={!marksAvailable}
          onClick={() => onMark("IN_PROGRESS")}
        >
          En curso
        </button>
        <button
          type="button"
          className={currentMark === "COMPLETED" ? styles.selectedAction : undefined}
          aria-pressed={currentMark === "COMPLETED"}
          disabled={!marksAvailable}
          onClick={() => onMark("COMPLETED")}
        >
          Completada
        </button>
      </div>
    </article>
  );
}

function GroupingSection({
  grouping,
  versionCourses,
  states,
  trajectory,
  progress,
  surplus,
  onMark,
}: {
  grouping: Grouping;
  versionCourses: readonly VersionCourse[];
  states: ReadonlyMap<VersionCourseId, DerivedCourseState>;
  trajectory: StudentTrajectory;
  progress: GroupingCreditProgress;
  surplus: GroupingElectiveState | undefined;
  onMark: (versionCourseId: VersionCourseId, mark: Mark) => void;
}) {
  /* El excedente se cuenta en créditos y no señala ninguna asignatura: con dos
     optativas aprobadas compitiendo por un cupo, cuál «sobra» dependería del
     orden interno del motor, que no es una afirmación académica. */
  const fullNote = surplus ? electivesFullNote(surplus, courseReference) : undefined;
  const excess = surplus ? surplusNote(surplus) : undefined;
  const [expanded, setExpanded] = useState(true);
  const contentId = useId();

  return (
    <section data-grouping={grouping.id} className={`${styles.grouping} sm-grouping`} aria-labelledby={`grouping-${grouping.id}`}>
      <h4 id={`grouping-${grouping.id}`} className={styles.groupingHeading}>
        <button type="button" className={styles.groupingToggle}
          aria-expanded={expanded} aria-controls={contentId} onClick={() => setExpanded(value => !value)}>
          <span className={`${styles.groupingName} sm-grouping-name`}>{grouping.name}</span>
          <span className={`${styles.componentCredits} sm-required`}>{grouping.requiredCredits} créditos requeridos</span>
          <CollapseChevron />
        </button>
      </h4>
      <ProgressBar
        {...satisfiedProgressBarArguments(progress, progress.requiredCredits)}
      />
      {excess || fullNote ? (
        <p className={styles.groupingSurplus}>
          {[excess, fullNote].filter(Boolean).join(" · ")}
        </p>
      ) : null}
      <div id={contentId} className={`${styles.courseGrid} sm-course-grid`} hidden={!expanded}>
        {versionCourses.map((versionCourse) => (
          <CourseCard
            key={versionCourse.id}
            versionCourse={versionCourse}
            state={states.get(versionCourse.id) ?? "BLOCKED"}
            trajectory={trajectory}
            onMark={(mark) => onMark(versionCourse.id, mark)}
          />
        ))}
      </div>
    </section>
  );
}

function ComponentSection({
  component,
  states,
  trajectory,
  progress,
  electiveStates,
  onMark,
}: {
  component: Component;
  states: ReadonlyMap<VersionCourseId, DerivedCourseState>;
  trajectory: StudentTrajectory;
  progress: ComponentCreditProgress;
  electiveStates: ReadonlyMap<GroupingId, GroupingElectiveState>;
  onMark: (versionCourseId: VersionCourseId, mark: Mark) => void;
}) {
  const componentGroupings = groupingsByComponentId.get(component.id) ?? [];
  /* Estado de sesión, no persistido: abrir todo al entrar mantiene el plan
     legible de un vistazo y evita que el usuario tenga que recordar en qué
     estado lo dejó. */
  const [expanded, setExpanded] = useState(true);
  const contentId = `component-content-${component.id}`;

  return (
    <section data-component={component.id} className={`${styles.component} sm-component`} aria-labelledby={`component-${component.id}`}>
      {/* El encabezado ENTERO es el control: un objetivo amplio y predecible.
          Como es un `<button>` real, el teclado y los lectores de pantalla
          funcionan sin añadir manejadores propios. */}
      <h3 id={`component-${component.id}`} className={styles.componentTitle}>
        <button
        type="button"
        className={`${styles.componentHeading} sm-component-heading`}
        onClick={() => setExpanded((current) => !current)}
        aria-expanded={expanded}
        aria-controls={contentId}
      >
        <span className={`${styles.componentName} sm-component-name`}>{component.name}</span>
        <span className={`${styles.componentCredits} sm-required`}>
          {component.requiredCredits} créditos requeridos
        </span>
        <CollapseChevron />
        </button>
      </h3>
      {/* `hidden` NO desmonta: los hijos siguen montados en React y presentes
          en el DOM, y es el navegador quien los oculta. Se prefiere así porque
          conserva el estado interno de las tarjetas y evita medir alturas para
          animar; el coste es que el contenido plegado se sigue renderizando. */}
      <div id={contentId} hidden={!expanded}>
      {componentGroupings.length > 0 ? (
        <>
          <ProgressBar
            {...satisfiedProgressBarArguments(progress, progress.requiredCredits)}
          />
          {componentGroupings.map((grouping) => (
            <GroupingSection
              key={grouping.id}
              grouping={grouping}
              versionCourses={versionCoursesByGroupingId.get(grouping.id) ?? []}
              states={states}
              trajectory={trajectory}
              progress={progress.groupings.find(
                (groupingProgress) =>
                  groupingProgress.groupingId === grouping.id,
              )!}
              surplus={electiveStates.get(grouping.id)}
              onMark={onMark}
            />
          ))}
        </>
      ) : (
        <FreeChoiceSection component={component} trajectory={trajectory} />
      )}
      </div>
    </section>
  );
}

/* Libre Elección no tiene materias modeladas, pero sí recibe los créditos
   optativos que otras agrupaciones no pueden reconocer. La barra muestra esa
   estimación, no un reconocimiento confirmado por la Universidad: mientras no
   se verifique la norma aplicable, el rótulo y la nota lo dicen. */
function FreeChoiceSection({ component, trajectory }: { component: Component; trajectory: StudentTrajectory }) {
  const { evaluationContext, records, program, freeChoiceEntries } = useTrajectory();
  /* Acuerdo 155 de 2014: en Doble Titulación los créditos pendientes por
     componente y agrupación del segundo programa los determina su comité
     asesor. Esta estimación no los sustituye ni los anticipa. */
  const simulated = isSimulatedProgram(records, program.id);
  // Las dos fuentes del componente: excedente automático y lo declarado.
  const freeChoice = useMemo(
    () => calculateFreeChoiceProgress(evaluationContext, trajectory, component.requiredCredits, freeChoiceEntries),
    [evaluationContext, trajectory, component.requiredCredits, freeChoiceEntries],
  );
  const origins = useMemo(() => freeChoiceOrigins(evaluationContext, trajectory), [evaluationContext, trajectory]);
  const groupingName = (id: GroupingId) => snapshot.groupings.find(grouping => grouping.id === id)?.name ?? "otra agrupación";

  return (
    <div className={styles.freeChoice}>
      {/* La salvedad normativa completa vive en la documentación técnica; aquí
          basta una etiqueta discreta para no repetir advertencias largas. */}
      <p className={styles.freeChoiceBadgeRow}>
        <span className={styles.estimatedBadge}>Estimado</span>
      </p>
      <ProgressBar
        completedCredits={freeChoice.estimatedCredits}
        requiredCredits={freeChoice.requiredCredits}
        completedRatio={freeChoice.requiredCredits > 0 ? freeChoice.estimatedCredits / freeChoice.requiredCredits : 0}
        inProgressCredits={freeChoice.projectedCredits - freeChoice.estimatedCredits}
      />
      <p className={styles.freeChoiceNote}>
        Los créditos que exceden los requisitos de otras agrupaciones se contabilizan aquí de forma estimada.
        {simulated ? " En un plan simulado, los créditos del segundo programa los determina su comité asesor." : ""}
      </p>
      {origins.length > 0 ? (
        /* Se nombra la agrupación de origen y cuántas optativas hay detrás,
           nunca una asignatura concreta: con el cupo disputado, señalar a una
           sería una afirmación que no podemos sostener. */
        <ul className={styles.freeChoiceBreakdown}>
          {origins.map((origin) => (
            <li key={origin.groupingId}>
              <strong>{groupingName(origin.groupingId)}</strong>
              <span>{originNote(origin)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.unavailableProgressExplanation}>
          Todavía no hay créditos optativos por encima del cupo de ninguna agrupación.
        </p>
      )}
      <FreeChoiceEntries />
      {freeChoice.uncountedCredits > 0 ? (
        <p className={styles.freeChoiceNote}>
          Hay {freeChoice.uncountedCredits} créditos por encima de los {freeChoice.requiredCredits} que exige el
          componente. No se pierden del expediente, pero ya no suman en esta barra.
        </p>
      ) : null}
    </div>
  );
}

/* Asignaturas que el estudiante declara porque no están en el catálogo. Se
   presentan con su propio lenguaje —«Añadida por ti»— para que nunca se
   confundan con una materia oficial del plan. */
function FreeChoiceEntries() {
  const { freeChoiceEntries, saveFreeChoiceEntry, removeFreeChoiceEntry, program, ready } = useTrajectory();
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [draft, setDraft] = useState<FreeChoiceDraft>(emptyDraft);
  const [errors, setErrors] = useState<Partial<Record<keyof FreeChoiceDraft, string>>>({});
  const planCodes = useMemo(
    () => new Set(program.snapshot.versionCourses.map((course) => course.academicCode)),
    [program],
  );
  const formId = useId();

  const open = (id: string | "new") => {
    const entry = freeChoiceEntries.find((item) => item.id === id);
    setDraft(entry ? draftOf(entry) : emptyDraft());
    setErrors({});
    setEditing(id);
  };
  const close = () => { setEditing(null); setErrors({}); };
  const submit = () => {
    const result = validateDraft(draft, {
      id: editing === "new" ? undefined : editing ?? undefined,
      entries: freeChoiceEntries,
      planCodes,
    });
    if (!result.ok) { setErrors(result.errors); return; }
    saveFreeChoiceEntry(result.entry);
    close();
  };
  const field = (key: keyof FreeChoiceDraft, value: string) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  return (
    <section className={styles.manualEntries} aria-label="Asignaturas añadidas a Libre Elección">
      {freeChoiceEntries.length > 0 ? (
        <ul className={styles.manualList}>
          {freeChoiceEntries.map((entry) => (
            <li key={entry.id}>
              <div className={styles.manualItem}>
                <strong>{entry.name}</strong>
                <span>
                  {entry.academicCode ? `${entry.academicCode} · ` : ""}
                  {entry.credits} {entry.credits === 1 ? "crédito" : "créditos"} ·{" "}
                  {entry.mark === "COMPLETED" ? "Completada" : "En curso"} · Añadida por ti
                </span>
              </div>
              <div className={styles.manualItemActions}>
                <button type="button" onClick={() => open(entry.id)} disabled={!ready}>
                  Editar<span className={styles.visuallyHidden}> {entry.name}</span>
                </button>
                <button type="button" onClick={() => removeFreeChoiceEntry(entry.id)} disabled={!ready}>
                  Eliminar<span className={styles.visuallyHidden}> {entry.name}</span>
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      {editing === null ? (
        <button type="button" className={styles.manualAdd} onClick={() => open("new")} disabled={!ready}>
          Añadir asignatura
        </button>
      ) : (
        <div className={styles.manualForm}>
          <h4 id={`${formId}-title`}>{editing === "new" ? "Nueva asignatura" : "Editar asignatura"}</h4>
          <label htmlFor={`${formId}-name`}>Nombre de la asignatura</label>
          <input id={`${formId}-name`} value={draft.name} onChange={(event) => field("name", event.target.value)}
            aria-invalid={errors.name ? true : undefined} aria-describedby={errors.name ? `${formId}-name-error` : undefined} />
          {errors.name ? <p id={`${formId}-name-error`} className={styles.manualError}>{errors.name}</p> : null}

          <label htmlFor={`${formId}-credits`}>Créditos</label>
          <input id={`${formId}-credits`} inputMode="numeric" value={draft.credits}
            onChange={(event) => field("credits", event.target.value)}
            aria-invalid={errors.credits ? true : undefined} aria-describedby={errors.credits ? `${formId}-credits-error` : undefined} />
          {errors.credits ? <p id={`${formId}-credits-error`} className={styles.manualError}>{errors.credits}</p> : null}

          <label htmlFor={`${formId}-mark`}>Estado</label>
          <select id={`${formId}-mark`} value={draft.mark}
            onChange={(event) => field("mark", event.target.value as FreeChoiceDraft["mark"])}>
            <option value="COMPLETED">Completada</option>
            <option value="IN_PROGRESS">En curso</option>
          </select>

          <label htmlFor={`${formId}-code`}>Código académico <span>(opcional)</span></label>
          <input id={`${formId}-code`} value={draft.academicCode} onChange={(event) => field("academicCode", event.target.value)}
            aria-invalid={errors.academicCode ? true : undefined} aria-describedby={errors.academicCode ? `${formId}-code-error` : undefined} />
          {errors.academicCode ? <p id={`${formId}-code-error`} className={styles.manualError}>{errors.academicCode}</p> : null}

          <div className={styles.manualFormActions}>
            <button type="button" onClick={close}>Cancelar</button>
            <button type="button" className={styles.manualPrimary} onClick={submit}>
              {editing === "new" ? "Añadir" : "Guardar"}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function ProgramCurriculumView({ playing, onToggleMotion }: { playing: boolean; onToggleMotion: () => void }) {
  const { fullView, planScale, toggle } = useDisplayMode();
  const [mobileProgressOpen, setMobileProgressOpen] = useState(false);
  const { trajectory, states, markCourse, evaluationContext, freeChoiceEntries } = useTrajectory();

  /* El total del plan incluye la estimación de Libre Elección: los 140 y 146
     créditos exigidos ya la contaban, y el excedente que la alimenta nunca
     estuvo en `satisfiedCredits`, así que no se duplica ningún crédito. */
  const plan = useMemo(
    () => planProgressWithFreeChoice(evaluationContext, trajectory, snapshot, freeChoiceEntries),
    [trajectory, evaluationContext, freeChoiceEntries],
  );
  const progress = plan.progress;
  // Un solo reparto para todas las agrupaciones del plan, en lugar de que cada
  // sección lo recalcule por su cuenta.
  const electiveStates = useMemo(
    () => groupingElectiveStates(evaluationContext, trajectory),
    [evaluationContext, trajectory],
  );
  const unmodeledNote = unmodeledComponentsNote(progress.components);
  const projection = planProgressProjection({
    satisfiedCredits: plan.satisfiedCredits,
    projectedSatisfiedCredits: plan.projectedSatisfiedCredits,
    requiredCredits: plan.requiredCredits,
  });
  const counts = courseStateCounts(states);
  const inProgressCredits = plan.projectedSatisfiedCredits - plan.satisfiedCredits;
  const programName = snapshot.academicProgram.name;
  const campus = programName.match(/\s*\(([^)]+)\)$/);
  const programTitle = campus ? programName.slice(0, campus.index) : programName;
  const markStart = programTitle.lastIndexOf(" ") + 1;

  return (
    <main data-program={data.id} className={`${styles.page} ${editorial.scope} sm-plan`} data-full-view={fullView} style={fullView ? { zoom: planScale } : undefined}>
      <header className={`${styles.hero} sm-hero`}>
        <div className={`${styles.heroCopy} sm-hero-copy`}>
          <div className="sm-hero-intro">
            <p className={styles.eyebrow}>{snapshot.university.name}</p>
            <h1 className={editorial.title}>
              {programTitle.slice(0, markStart)}<span className="sm-hero-mark">{programTitle.slice(markStart)}</span>
              {campus && <span className={styles.campus}>{campus[1]}</span>}
            </h1>
            <p className={styles.planName}>
              {snapshot.planVersion.name} ·{" "}
              {planVersionStatus(
                snapshot.planVersion.provenance,
                snapshot.planVersion.lifecycle,
              )}
            </p>
          </div>
          <section className={`${styles.progressCard} sm-plan-progress`} aria-labelledby="progress-title" data-expanded={mobileProgressOpen}>
            <div className="sm-plan-tools" hidden>
              <button type="button" aria-controls="plan-progress-details" aria-expanded={mobileProgressOpen}
                onClick={() => setMobileProgressOpen((current) => !current)}>Detalles del progreso</button>
              <button type="button" onClick={toggle}>Vista completa</button>
            </div>
            <div className="sm-progress-details" id="plan-progress-details">
              <h2 id="progress-title">Progreso académico</h2>
              <ProgressBar
                completedCredits={plan.satisfiedCredits}
                requiredCredits={plan.requiredCredits}
                completedRatio={plan.requiredCredits > 0 ? plan.satisfiedCredits / plan.requiredCredits : 0}
                inProgressCredits={inProgressCredits}
                projection={projection}
                counts={counts}
              />
              {unmodeledNote ? (
                <p className={styles.unmodeledCreditsNote}>
                  {unmodeledNote.text}
                </p>
              ) : null}
            </div>
          </section>
        </div>
        <SideraSpatial completed={plan.satisfiedCredits} inProgress={inProgressCredits} total={plan.requiredCredits}
          playing={playing} onToggle={onToggleMotion} />
      </header>

      <section className={`${styles.curriculumTree} sm-plan-body`} aria-labelledby="plan-components-title">
        <h2 id="plan-components-title" className={styles.contentTitle}>Componentes del plan</h2>
        {snapshot.components.map((component) => (
          <ComponentSection
            key={component.id}
            component={component}
            states={states}
            trajectory={trajectory}
            progress={progress.components.find(
              (componentProgress) =>
                componentProgress.componentId === component.id,
            )!}
            electiveStates={electiveStates}
            onMark={markCourse}
          />
        ))}
      </section>
    </main>
  );
}

return ProgramCurriculumView;
}

const views = new Map([...programs, historicalComputing].map(program => [program.snapshot.planVersion.id, createCurriculumView(program)]));
export function CurriculumView() {
  const { program } = useTrajectory();
  const [playing, setPlaying] = useState(true);
  useEffect(() => {
    setOriginalCourseMotion(playing);
    setCatalogMotion(playing);
  }, [playing]);
  const View = views.get(program.snapshot.planVersion.id)!;
  return <View playing={playing} onToggleMotion={() => setPlaying(value => !value)} />;
}
