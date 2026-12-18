import type { VersionCourseId } from "@sidera/curriculum-domain";
import type { AcademicRecords, FreeChoiceEntry, ProgramRecord, TrajectoryMark } from "@sidera/curriculum-engine";
import { previewDualActivation, recordTrajectory } from "@sidera/curriculum-engine";
import { historicalComputing, historicalModels, programModels, programs, verifiedShared, type AcademicProgramData } from "./programs";
import { planProgressWithFreeChoice } from "./plan-progress";
import { repairSharedFacts } from "./shared-fact-repair";

const current = programs[0]!;
const oldId = historicalComputing.snapshot.planVersion.id;
const newId = current.snapshot.planVersion.id;
const byCode = new Map(current.snapshot.versionCourses.map(course => [course.academicCode, course]));
const oldCourses = historicalComputing.versionCoursesById;
const additions = current.snapshot.versionCourses.filter(course => !historicalComputing.coursesById.has(course.courseId));
const normalized = (value: string) => value.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").toLowerCase();

export function needsComputingTransition(records: AcademicRecords) {
  const old = records.plans[oldId];
  return !records.computingTransition2026 && !!old &&
    (Object.keys(old.marks).length > 0 || Object.keys(old.externalCompleted).length > 0 || !!old.freeChoice?.length);
}

export function repairLegacySharedFacts(records: AcademicRecords) {
  // El fallo que corrige esta reparación solo afectaba a los planes anteriores.
  // En 2026, «Sin marcar» puede ser una resolución explícita de la transición.
  const models = needsComputingTransition(records)
    ? historicalModels
    : historicalModels.filter(model => model.context.planVersionId !== oldId);
  return repairSharedFacts(records, models);
}

export function transitionProgress(plan: ProgramRecord, program: AcademicProgramData) {
  const trajectory = recordTrajectory(plan, program.evaluationContext);
  return planProgressWithFreeChoice(program.evaluationContext, trajectory, program.snapshot, plan.freeChoice ?? []);
}

export function transitionDualConflicts(records: AcademicRecords) {
  if (!records.dual) return [];
  const preview = previewDualActivation(records, programModels, verifiedShared);
  const conflicts = new Set(preview.conflicts.map(conflict => conflict.courseId));
  for (const id of verifiedShared) {
    const saved = records.sharedFacts[id];
    const detected = preview.next.sharedFacts[id];
    if (saved && saved !== "UNMARKED" && detected !== saved) conflicts.add(id);
  }
  return [...conflicts];
}

export async function applyAutomaticComputingTransition(
  records: AcademicRecords,
  persist: (next: AcademicRecords) => Promise<boolean>,
) {
  const preview = previewComputingTransition(records);
  if (preview.next === records || preview.questions.length || preview.transfers.length ||
      transitionDualConflicts(preview.next).length) return { records, failed: false };

  return await persist(preview.next)
    ? { records: preview.next, failed: false }
    : { records, failed: true };
}

export type TransitionQuestion = { key: string; label: string; options: string[]; required: boolean };
const labels = { UNMARKED: "Sin marcar", COMPLETED: "Completada", IN_PROGRESS: "En curso" };

export function previewComputingTransition(records: AcademicRecords, choices: Record<string, string> = {}) {
  const old = records.plans[oldId];
  const destination = records.plans[newId];
  const questions: TransitionQuestion[] = [];
  const transfers: string[] = [];
  if (!old || !needsComputingTransition(records)) return { next: records, questions, transfers, ready: true };
  const marks = { ...destination?.marks };
  const externalCompleted = { ...destination?.externalCompleted };
  const entries = new Map((destination?.freeChoice ?? []).map(entry => [entry.id, entry]));
  const ask = (key: string, label: string, options: string[], required = true) => {
    questions.push({ key, label, options, required });
    return choices[key];
  };
  function mergeMark(id: string, mark: TrajectoryMark, source: string) {
    const existing = marks[id];
    if (existing !== undefined && mark !== existing) {
      const choice = ask("mark:" + source, "Estados distintos para " + source, [labels[existing], labels[mark]]);
      if (choice !== labels[mark]) return;
    }
    marks[id] = mark;
  }
  for (const [id, mark] of Object.entries(old.marks)) {
    const previous = oldCourses.get(id as VersionCourseId);
    const course = previous && byCode.get(previous.academicCode);
    mergeMark(course?.id ?? id, mark, course?.academicCode ?? id);
  }
  for (const [id, value] of Object.entries(old.externalCompleted)) {
    if (id in externalCompleted && externalCompleted[id] !== value &&
      ask("external:" + id, "Cumplimiento externo distinto para " + id, ["Conservar 2026", "Usar 2024"]) !== "Usar 2024") continue;
    externalCompleted[id] = value;
  }
  for (const entry of old.freeChoice ?? []) {
    const existing = entries.get(entry.id);
    if (existing && (["name", "mark", "credits", "academicCode"] as const).some(key => existing[key] !== entry[key]) &&
      ask("entry:" + entry.id, "Registro manual distinto: " + entry.name, ["Conservar 2026", "Usar 2024"]) !== "Usar 2024") continue;
    // Dos identificadores locales pueden designar el mismo código en historiales distintos.
    const duplicate = entry.academicCode && [...entries.values()].find(other =>
      other.id !== entry.id && other.academicCode?.trim() === entry.academicCode?.trim());
    if (duplicate) {
      const describe = (record: FreeChoiceEntry) => record.name + " · " + record.credits + " créditos · " + labels[record.mark];
      const selected = ask("manual-code:" + entry.id, "Dos registros manuales con código " + entry.academicCode,
        ["Conservar destino: " + describe(duplicate), "Conservar origen: " + describe(entry)]);
      if (!selected?.startsWith("Conservar origen:")) continue;
      entries.delete(duplicate.id);
    }
    entries.set(entry.id, entry);
  }
  const freeChoice: FreeChoiceEntry[] = [];
  for (const entry of entries.values()) {
    const course = entry.academicCode
      ? byCode.get(entry.academicCode.trim())
      : additions.find(course => normalized(current.coursesById.get(course.courseId)!.name) === normalized(entry.name));
    if (!course) { freeChoice.push(entry); continue; }
    const ref = current.courseReference(course.id);
    if (!entry.academicCode && ask("name:" + entry.id, "Posible coincidencia por nombre: " + ref,
      ["Conservar como materia distinta", "Confirmar coincidencia"], false) !== "Confirmar coincidencia") {
      freeChoice.push(entry);
      continue;
    }
    const label = ref + " · " + labels[entry.mark] + " · " + entry.credits + " → " + course.credits + " créditos";
    if (entry.credits !== course.credits) ask("credits:" + entry.id, label, ["Aceptar los créditos del catálogo"]);
    transfers.push(label);
    mergeMark(course.id, entry.mark, course.academicCode + " · " + entry.id);
  }
  const next: AcademicRecords = {
    ...records, computingTransition2026: true,
    plans: { ...records.plans, [newId]: { marks, externalCompleted, freeChoice } },
  };
  return { next, questions, transfers, ready: questions.every(q => !q.required || q.options.includes(choices[q.key] ?? "")) };
}
