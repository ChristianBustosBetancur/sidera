import type { CourseSceneId } from "./course-scenes.mjs";

export const COURSE_SCENE_BY_CODE: Readonly<Record<string, CourseSceneId>>;
export function sceneForCourseCode(code: string | number): CourseSceneId | null;
