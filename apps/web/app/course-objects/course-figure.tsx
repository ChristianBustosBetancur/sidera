import { CatalogObject } from "./catalog/catalog-object";
import { CourseObject } from "./course-object";
import { sceneForCourseCode } from "./course-scene-codes.mjs";

export function CourseFigure({ code, fallback }: { code: string; fallback?: string }) {
  const scene = sceneForCourseCode(code);
  return scene
    ? <CourseObject key={code} kind={scene} fallback={fallback} />
    : <CatalogObject key={code} code={code} fallback={fallback} />;
}
