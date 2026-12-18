import type { Grouping, PlanVersionId } from "@sidera/curriculum-domain";
import { courseCompleted } from "@sidera/curriculum-domain";
import { buildCourseRows, definitions, groupingIds, unalCs2024Official as historical, type CourseDefinition } from "../unal-cs-2024-official/index.js";

// Artículo 1, docs/curriculum-sources/acuerdo-0011-2026-computacion.md
const planVersion = { ...historical.planVersion, id: "unal-cs-medellin-acuerdo-0011-2026" as PlanVersionId, name: "Acuerdo 0011 de 2026" };
const elective = (code: string, name: string, credits: number, group: keyof typeof groupingIds, ...prerequisites: string[]): CourseDefinition =>
  ({ code, name, credits, mandatory: false, groupingId: groupingIds[group], prerequisites });

const degreeWork = definitions.find(course => course.code === "3010664")!;
const rows = buildCourseRows([
  ...definitions.map(course => course.code === "3011247" ? { ...course, name: "Combinatoria intermedia" } : course),
  elective("3006918", "Análisis de regresión", 4, "naturalSciences", "3006929"),
  elective("3010931", "Teoría de la información", 4, "algorithms", "1000006-M", "3006934"),
  elective("3011474", "Geometría computacional", 4, "algorithms", "3010392"),
  elective("3011475", "Algoritmos aleatorios", 4, "algorithms", "3010392"),
  elective("3011365", "Introducción a la arquitectura de computadores", 3, "computerSystems", "3007741", "3010390"),
  elective("3011093", "Computación paralela", 3, "computerSystems", "3007741"),
  elective("3010121", "Computación en la nube", 3, "computerSystems", "3007741"),
  elective("3011035", "Introducción a la minería de datos", 4, "appliedComputing", "3006929"),
  elective("3011476", "Ciencia de datos en producción", 3, "appliedComputing", "3006929", "3011063"),
  { ...degreeWork, code: "3010665", name: "Cursos de posgrado" },
], planVersion.id, "unal-cs-2026");
const modalities = rows.versionCourses.filter(course => course.groupingId === groupingIds.degreeWork);
const groupings: Grouping[] = historical.groupings.map(group => group.id === groupingIds.degreeWork
  ? { ...group, completionRequirement: { type: "ANY", children: modalities.map(course => courseCompleted(course.id)) } }
  : group);

export const unalCs2026 = {
  ...historical, ...rows, planVersion, groupings,
  components: historical.components.map(component => ({ ...component, planVersionId: planVersion.id })),
};
