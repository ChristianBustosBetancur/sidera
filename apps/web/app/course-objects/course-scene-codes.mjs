// Correspondencias del paquete Sidera_Course_Objects, separadas para cargar
// el motor Canvas solo cuando una de las tarjetas se acerca al viewport.
export const COURSE_SCENE_BY_CODE = Object.freeze({
  "1000004": "differential",
  "1000005": "integral",
  "1000003": "linear-algebra",
  "1000008": "vector-geometry",
  "1000007": "differential-equations",
  "3006900": "graph-theory",
});

export function sceneForCourseCode(code) {
  return COURSE_SCENE_BY_CODE[String(code).trim().replace(/-M$/i, "")] ?? null;
}
