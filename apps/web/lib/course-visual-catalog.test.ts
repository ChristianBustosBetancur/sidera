import { unalCs2026, unalMathematics2020 } from "@sidera/curriculum-snapshot";
import { expect, it } from "vitest";
import { CATALOG } from "../app/course-objects/catalog/catalog.mjs";
import { sceneForCourseCode } from "../app/course-objects/course-scene-codes.mjs";

it("covers every current academic code once and retains the six original figures", () => {
  const academicCodes = new Set([
    ...unalCs2026.versionCourses.map(course => course.academicCode),
    ...unalMathematics2020.versionCourses.map(course => course.academicCode),
  ]);
  expect(CATALOG).toHaveLength(105);
  expect(new Set(CATALOG.map(figure => figure.code))).toEqual(academicCodes);
  expect(CATALOG.filter(figure => figure.kind === "character")).toHaveLength(12);
  expect(CATALOG.filter(figure => figure.kind === "object")).toHaveLength(87);
  const originals = CATALOG.filter(figure => figure.kind === "legacy").map(figure => figure.code);
  expect(originals).toHaveLength(6);
  expect(new Set(originals)).toEqual(new Set([...academicCodes].filter(sceneForCourseCode)));
});
