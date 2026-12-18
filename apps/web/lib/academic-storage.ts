import type { AcademicRecords } from "@sidera/curriculum-engine";
import { academicRecordsSchema } from "@sidera/curriculum-schema";
import { historicalComputing, programs } from "./programs";
import { loadTrajectory } from "./trajectory-storage";

export const ACADEMIC_STORAGE_KEY = "sidera:academic-records:v2";
export function emptyAcademicRecords(): AcademicRecords {
  return { formatVersion: 2, activeProgram: "computing", dual: false, plans: {}, sharedFacts: {} };
}

export function loadAcademicRecords(): { records: AcademicRecords; writable: boolean; baseline: string | null } {
  try {
    const raw = localStorage.getItem(ACADEMIC_STORAGE_KEY);
    if (raw !== null) {
      const parsed = academicRecordsSchema.safeParse(JSON.parse(raw));
      if (parsed.success && programs.some(program => program.id === parsed.data.activeProgram)) {
        // Migración: un modo dual guardado antes de distinguir carrera real de
        // carrera simulada adopta el programa activo como origen. No se
        // interrumpe al estudiante para preguntárselo, y puede cambiarlo.
        const records = parsed.data.dual && parsed.data.originProgram === undefined
          ? { ...parsed.data, originProgram: parsed.data.activeProgram }
          : parsed.data;
        return { records, writable: true, baseline: raw };
      }
      // Preserve an unsupported/newer or damaged payload, rather than replacing it.
      return { records: emptyAcademicRecords(), writable: false, baseline: raw };
    }
    const legacy = loadTrajectory();
    const records = emptyAcademicRecords();
    if (!legacy.inProgressVersionCourseIds.length && !legacy.completedVersionCourseIds.length) return { records, writable: true, baseline: null };
    records.plans[historicalComputing.snapshot.planVersion.id] = {
      marks: Object.fromEntries([
        ...legacy.inProgressVersionCourseIds.map(id => [id, "IN_PROGRESS" as const]),
        ...legacy.completedVersionCourseIds.map(id => [id, "COMPLETED" as const]),
      ]),
      externalCompleted: {},
    };
    return { records, writable: true, baseline: null };
  } catch {
    return { records: emptyAcademicRecords(), writable: false, baseline: null };
  }
}

export function saveAcademicRecords(records: AcademicRecords): boolean {
  try {
    localStorage.setItem(ACADEMIC_STORAGE_KEY, JSON.stringify(academicRecordsSchema.parse(records)));
    return true;
  } catch {
    return false;
  }
}
