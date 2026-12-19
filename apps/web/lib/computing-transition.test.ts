import { describe, expect, it, vi } from "vitest";
import { calculatePlanProgress, deriveVersionCourseState, reconcileTrajectory, type FreeChoiceEntry, type ProgramRecord } from "@sidera/curriculum-engine";
import { academicRecordsSchema } from "@sidera/curriculum-schema";
import { emptyAcademicRecords } from "./academic-storage";
import { applyAutomaticComputingTransition, needsComputingTransition, previewComputingTransition, repairLegacySharedFacts, transitionDualConflicts, transitionProgress } from "./computing-transition";
import { historicalComputing, programs, verifiedShared } from "./programs";

const [cs, math] = [programs[0]!, programs[1]!];
const oldId = historicalComputing.snapshot.planVersion.id;
const newId = cs.snapshot.planVersion.id;
const id = (code: string) => cs.snapshot.versionCourses.find(course => course.academicCode === code)!.id;
const manual: FreeChoiceEntry = { id: "local-1", name: "Regresión", academicCode: "3006918", credits: 4, mark: "IN_PROGRESS", origin: "manual" };
function fixture(entries: FreeChoiceEntry[]) {
  const record: ProgramRecord = { marks: { "unal-cs-2024:1000004-M": "COMPLETED", "unal-cs-2024:1000005-M": "IN_PROGRESS" }, externalCompleted: {}, freeChoice: entries };
  return { ...emptyAcademicRecords(), activeProgram: math.id, dual: true, originProgram: cs.id, sharedFacts: { "unal:1000004-M": "COMPLETED" as const },
    plans: { [oldId]: record, [math.snapshot.planVersion.id]: { marks: {}, externalCompleted: { "unal:3007744": true } } } };
}

describe("selección de la transición al cargar", () => {
  it("abre 2026 sin escribir para quien no tiene historial previo", async () => {
    const records = emptyAcademicRecords();
    const persist = vi.fn(async () => true);
    expect(needsComputingTransition(records)).toBe(false);
    expect(await applyAutomaticComputingTransition(records, persist)).toEqual({ records, failed: false });
    expect(persist).not.toHaveBeenCalled();
  });

  it("guarda una sola vez un historial sin conflictos y conserva 2024 y la Doble Titulación", async () => {
    const entry = { ...manual, name: "Otra materia", academicCode: "OTRA" };
    const records = fixture([entry]);
    const original = structuredClone(records);
    const persist = vi.fn(async () => true);
    const result = await applyAutomaticComputingTransition(records, persist);
    expect(result.failed).toBe(false);
    expect(persist).toHaveBeenCalledExactlyOnceWith(result.records);
    expect(result.records).toMatchObject({
      ...original,
      computingTransition2026: true,
      plans: { ...original.plans, [newId]: {
        marks: { [id("1000004-M")]: "COMPLETED", [id("1000005-M")]: "IN_PROGRESS" }, freeChoice: [entry],
      } },
    });
    expect(records).toEqual(original);
    const reloaded = academicRecordsSchema.parse(JSON.parse(JSON.stringify(result.records)));
    expect((await applyAutomaticComputingTransition(reloaded, persist)).records).toBe(reloaded);
    expect(persist).toHaveBeenCalledTimes(1);
  });

  it("conserva el plan de origen si falla la escritura protegida", async () => {
    const records = fixture([]);
    const persist = vi.fn(async () => false);
    const result = await applyAutomaticComputingTransition(records, persist);
    expect(result.records).toBe(records);
    expect(result.failed).toBe(true);
    expect(needsComputingTransition(result.records)).toBe(true);
  });

  it.each(["código", "nombre", "estado", "Doble Titulación", "hecho compartido"])(
    "reserva la confirmación si hay una discrepancia por %s",
    async scenario => {
      const records = fixture(scenario === "código" ? [manual]
        : scenario === "nombre" ? [{ ...manual, academicCode: undefined, name: "Análisis de regresión" }] : []);
      const shared = math.snapshot.versionCourses.find(course => course.academicCode === "1000004-M")!;
      if (scenario === "estado") records.plans[newId] = {
        marks: { [id("1000004-M")]: "IN_PROGRESS" }, externalCompleted: {},
      };
      if (scenario === "Doble Titulación") records.plans[math.snapshot.planVersion.id]!.marks[shared.id] = "IN_PROGRESS";
      if (scenario === "hecho compartido") records.plans[oldId]!.marks["unal-cs-2024:1000004-M"] = "IN_PROGRESS";

      const persist = vi.fn(async () => true);
      expect((await applyAutomaticComputingTransition(records, persist)).records).toBe(records);
      expect(persist).not.toHaveBeenCalled();
      const preview = previewComputingTransition(records);
      if (scenario === "Doble Titulación" || scenario === "hecho compartido") {
        expect(transitionDualConflicts(preview.next)).toContain(shared.courseId);
        expect(preview.next.sharedFacts).toEqual(records.sharedFacts);
      }
      expect(needsComputingTransition(records)).toBe(true);
    },
  );
});

describe("transición personal al acuerdo 0011", () => {
  it("previsualiza sin escribir, conserva ambas carreras y reabrir no importa dos veces", () => {
    const other = { ...manual, id: "otra", academicCode: "OTRA", name: "Otra materia", mark: "COMPLETED" as const };
    const records = fixture([manual, other]);
    const original = structuredClone(records);
    const preview = previewComputingTransition(records);
    expect(records).toEqual(original);
    expect(preview.ready).toBe(true);
    expect(preview.questions).toEqual([]);
    expect(preview.next).toMatchObject({ ...records, plans: { ...records.plans, [newId]: {
      marks: { [id("1000004-M")]: "COMPLETED", [id("1000005-M")]: "IN_PROGRESS", [id("3006918")]: "IN_PROGRESS" }, freeChoice: [other],
    } } });
    const before = transitionProgress(records.plans[oldId]!, historicalComputing);
    const after = transitionProgress(preview.next.plans[newId]!, cs);
    expect(after.satisfiedCredits).toBe(before.satisfiedCredits);
    expect(after.projectedSatisfiedCredits).toBe(before.projectedSatisfiedCredits);
    const reloaded = academicRecordsSchema.parse(JSON.parse(JSON.stringify(preview.next)));
    expect(needsComputingTransition(reloaded)).toBe(false);
    expect(previewComputingTransition(reloaded).next).toBe(reloaded);
  });
  it("usa el código primero y requiere confirmación para transferir por nombre", () => {
    const named = { ...manual, id: "sin-codigo", name: "Analisis de regresion" };
    delete named.academicCode;
    const different = { ...named, id: "otro", academicCode: "OTRO" };
    const records = fixture([named, different]);
    expect(previewComputingTransition(records).next.plans[newId]?.freeChoice).toEqual([named, different]);
    const preview = previewComputingTransition(records, { "name:sin-codigo": "Confirmar coincidencia" });
    expect(preview.next.plans[newId]?.freeChoice).toEqual([different]);
    expect(preview.next.plans[newId]?.marks[id("3006918")]).toBe("IN_PROGRESS");
  });
  it("exige resolver estados incompatibles y diferencias de créditos antes de aplicar", () => {
    const records = fixture([{ ...manual, credits: 3 }]);
    records.plans[newId] = { marks: { [id("3006918")]: "COMPLETED" }, externalCompleted: {} };
    const preview = previewComputingTransition(records);
    expect(preview.ready).toBe(false);
    const answers = Object.fromEntries(preview.questions.map(q => [q.key, q.options[0]!]));
    const chosen = previewComputingTransition(records, answers);
    expect(chosen.ready).toBe(true);
    expect(chosen.next.plans[newId]?.marks[id("3006918")]).toBe("COMPLETED");
    expect(chosen.next.plans[oldId]).toEqual(records.plans[oldId]);
  });

  it("evita el doble conteo si un manual con código exacto coincide con una marca ya trasladada", () => {
    const records = fixture([{
      ...manual, name: "Cálculo diferencial", academicCode: "1000004-M", mark: "COMPLETED",
    }]);
    const preview = previewComputingTransition(records);
    const nextPlan = preview.next.plans[newId]!;
    expect(preview.ready).toBe(true);
    expect(nextPlan.freeChoice).toEqual([]);
    expect(transitionProgress(nextPlan, cs).satisfiedCredits).toBe(4);
    expect(preview.next.plans[oldId]).toEqual(records.plans[oldId]);
  });

  it("mantiene la reparación de Matemáticas mientras Computación sigue en 2024", () => {
    const records = fixture([]);
    const mathPlanId = math.snapshot.planVersion.id;
    const shared = math.snapshot.versionCourses.find(course => course.academicCode === "1000004-M")!;
    const { records: repaired } = repairLegacySharedFacts(records);
    expect(repaired.plans[mathPlanId]?.marks[shared.id]).toBe("COMPLETED");
    expect(repaired.plans[oldId]).toEqual(records.plans[oldId]);
  });

  it("conserva al recargar un Sin marcar resuelto explícitamente en el plan simulado 2026", () => {
    const records = { ...fixture([]), originProgram: math.id };
    records.plans[newId] = { marks: { [id("1000004-M")]: "UNMARKED" }, externalCompleted: {} };
    const preview = previewComputingTransition(records, { "mark:1000004-M": "Sin marcar" });
    expect(preview.ready).toBe(true);
    expect(preview.next.plans[newId]?.marks[id("1000004-M")]).toBe("UNMARKED");
    const reloaded = academicRecordsSchema.parse(JSON.parse(JSON.stringify(preview.next)));
    expect(repairLegacySharedFacts(reloaded).records).toEqual(reloaded);
  });
});

describe("catálogo de Computación 2026", () => {
  it("conserva el histórico, los mínimos y la identidad académica", () => {
    expect(historicalComputing.snapshot.versionCourses).toHaveLength(60);
    expect(cs.snapshot.versionCourses).toHaveLength(70);
    expect(cs.snapshot.components.map(c => c.requiredCredits)).toEqual([61, 56, 29]);
    expect(cs.snapshot.planVersion.requiredCredits).toBe(146);
    expect(cs.snapshot.versionCourses.some(c => c.academicCode === "301389")).toBe(false);
    expect(id("3010389")).toBeDefined();
  });
  it.each([
    ["3006918", 4, ["3006929"]], ["3010931", 4, ["1000006-M", "3006934"]],
    ["3011474", 4, ["3010392"]], ["3011475", 4, ["3010392"]],
    ["3011365", 3, ["3007741", "3010390"]], ["3011093", 3, ["3007741"]], ["3010121", 3, ["3007741"]],
    ["3011035", 4, ["3006929"]], ["3011476", 3, ["3006929", "3011063"]],
  ] as [string, number, string[]][])("evalúa todos los prerrequisitos de %s", (code, credits, prerequisites) => {
    const course = cs.versionCoursesById.get(id(code))!;
    expect(course).toMatchObject({ credits, mandatory: false });
    expect(verifiedShared).not.toContain(course.courseId);
    const completedVersionCourseIds = prerequisites.map(id);
    const state = (ids: typeof completedVersionCourseIds) => deriveVersionCourseState(course.id, cs.evaluationContext, { completedVersionCourseIds: ids, inProgressVersionCourseIds: [] }).state;
    expect(state(completedVersionCourseIds)).toBe("AVAILABLE");
    for (const needed of completedVersionCourseIds) expect(state(completedVersionCourseIds.filter(x => x !== needed))).toBe("BLOCKED");
  });
  it("aplica el límite de 34 créditos aprobados a las dos modalidades", () => {
    const base = ["3010393", "3010392", "3008082", "3006995", "3006886", "3010391", "3007867", "3007865"].map(id);
    for (const modality of ["3010664", "3010665"]) {
      const state = (completed: string, inProgress: string) => deriveVersionCourseState(id(modality), cs.evaluationContext, {
        completedVersionCourseIds: [...base, id(completed)], inProgressVersionCourseIds: [id(inProgress)],
      }).state;
      expect(state("3011093", "3011474")).toBe("BLOCKED"); // 33 aprobados
      expect(state("3011474", "3011093")).toBe("AVAILABLE"); // 34 aprobados
    }
  });
  it("cuenta en Libre Elección solo los créditos de las nuevas optativas que exceden el cupo", () => {
    const marks = Object.fromEntries(["3011474", "3011475"].map(code => [id(code), "COMPLETED" as const]));
    const progress = transitionProgress({ marks, externalCompleted: {} }, cs);
    expect(progress.freeChoice.surplusApproved).toBe(1);
    expect(progress.satisfiedCredits).toBe(8);
  });
  it("reconoce una sola modalidad en avance aprobado, proyección, umbrales y excedentes", () => {
    const modalities = [id("3010664"), id("3010665")];
    for (const course of modalities) {
      expect(cs.versionCoursesById.get(course)?.requirements).toMatchObject({ type: "MIN_COMPONENT_CREDITS", credits: 34 });
      expect(deriveVersionCourseState(course, cs.evaluationContext, { completedVersionCourseIds: modalities.filter(x => x !== course), inProgressVersionCourseIds: [] }).state).toBe("BLOCKED");
    }
    for (const marks of [
      { [modalities[0]!]: "COMPLETED" }, { [modalities[1]!]: "COMPLETED" },
      { [modalities[0]!]: "COMPLETED", [modalities[1]!]: "IN_PROGRESS" },
      { [modalities[0]!]: "IN_PROGRESS", [modalities[1]!]: "COMPLETED" },
      { [modalities[0]!]: "COMPLETED", [modalities[1]!]: "COMPLETED" },
    ] as ProgramRecord["marks"][]) {
      const progress = transitionProgress({ marks, externalCompleted: {} }, cs);
      expect([progress.satisfiedCredits, progress.projectedSatisfiedCredits, progress.freeChoice.projectedCredits]).toEqual([8, 8, 0]);
    }
    const both = { completedVersionCourseIds: modalities, inProgressVersionCourseIds: [] };
    const inProgress = transitionProgress({
      marks: Object.fromEntries(modalities.map(id => [id, "IN_PROGRESS"])), externalCompleted: {},
    }, cs);
    expect([inProgress.satisfiedCredits, inProgress.projectedSatisfiedCredits, inProgress.freeChoice.projectedCredits]).toEqual([0, 8, 0]);
    expect(calculatePlanProgress(cs.evaluationContext, both, 146).completedCredits).toBe(8);
    expect(reconcileTrajectory({ versionCourseId: id("1000004-M"), mark: "UNMARKED" }, cs.evaluationContext, both).nextTrajectory.completedVersionCourseIds).toEqual(modalities);
  });
});
