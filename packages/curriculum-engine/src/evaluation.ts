import type {
  Component,
  ComponentId,
  CourseId,
  Grouping,
  GroupingId,
  RequirementExpression,
  VersionCourse,
  VersionCourseId,
} from "@sidera/curriculum-domain";
import type {
  CompositeRequirementEvaluation,
  CurriculumEvaluationContext,
  EvaluationDiagnostic,
  RequirementEvaluationNode,
  StudentTrajectory,
  VersionCourseEligibilityEvaluation,
} from "./types.js";

export type EvaluationIndexes = {
  versionCourses: ReadonlyMap<VersionCourseId, VersionCourse>;
  components: ReadonlyMap<ComponentId, Component>;
  groupings: ReadonlyMap<GroupingId, Grouping>;
  completedVersionCourseIds: ReadonlySet<VersionCourseId>;
  inProgressVersionCourseIds: ReadonlySet<VersionCourseId>;
};

type EvaluationEnvironment = {
  context: CurriculumEvaluationContext;
  indexes: EvaluationIndexes;
  evaluatedVersionCourseId?: VersionCourseId;
};

/* Los mapas de plan (materias, componentes, agrupaciones) dependen solo del
   contexto; los dos conjuntos dependen de la trayectoria. Separarlos permite
   que un bucle de reconciliación rehaga únicamente lo que cambia en vez de
   reconstruirlo todo en cada evaluación. */
export function createEvaluationIndexes(
  context: CurriculumEvaluationContext,
  trajectory: StudentTrajectory,
  reusable?: Pick<EvaluationIndexes, "versionCourses" | "components" | "groupings">,
): EvaluationIndexes {
  if (reusable) {
    return {
      ...reusable,
      completedVersionCourseIds: new Set(trajectory.completedVersionCourseIds),
      inProgressVersionCourseIds: new Set(trajectory.inProgressVersionCourseIds),
    };
  }

  const components = new Map<ComponentId, Component>();
  for (const component of context.components) {
    if (component.planVersionId === context.planVersionId) {
      components.set(component.id, component);
    }
  }

  const groupings = new Map<GroupingId, Grouping>();
  for (const grouping of context.groupings) {
    groupings.set(grouping.id, grouping);
  }

  const versionCourses = new Map<VersionCourseId, VersionCourse>();
  for (const versionCourse of context.versionCourses) {
    if (versionCourse.planVersionId === context.planVersionId) {
      versionCourses.set(versionCourse.id, versionCourse);
    }
  }

  return {
    versionCourses,
    components,
    groupings,
    completedVersionCourseIds: new Set(trajectory.completedVersionCourseIds),
    inProgressVersionCourseIds: new Set(trajectory.inProgressVersionCourseIds),
  };
}

function unresolvedReference(
  referenceType: "VERSION_COURSE" | "COMPONENT" | "GROUPING" | "COURSE",
  referenceId: VersionCourseId | ComponentId | GroupingId | CourseId,
): EvaluationDiagnostic {
  return {
    code: "UNRESOLVED_REFERENCE",
    referenceType,
    referenceId,
  };
}

function isCompleted(
  versionCourseId: VersionCourseId,
  environment: EvaluationEnvironment,
): boolean {
  return (
    versionCourseId !== environment.evaluatedVersionCourseId &&
    environment.indexes.completedVersionCourseIds.has(versionCourseId)
  );
}

function completedCourses(environment: EvaluationEnvironment): readonly VersionCourse[] {
  const counted = new Set<GroupingId>();
  const evaluating = environment.evaluatedVersionCourseId && environment.indexes.versionCourses.get(environment.evaluatedVersionCourseId);
  return environment.context.versionCourses.filter(
    (versionCourse) =>
      versionCourse.planVersionId === environment.context.planVersionId &&
      environment.indexes.versionCourses.has(versionCourse.id) &&
      isCompleted(versionCourse.id, environment),
  ).filter(course => {
    if (!environment.indexes.groupings.get(course.groupingId)?.completionRequirement) return true;
    if (evaluating && evaluating.groupingId === course.groupingId || counted.has(course.groupingId)) return false;
    counted.add(course.groupingId);
    return true;
  });
}

function evaluateCourseRequirement(
  expression: Extract<
    RequirementExpression,
    { type: "COURSE_COMPLETED" | "COURSE_COMPLETED_OR_CONCURRENT" }
  >,
  environment: EvaluationEnvironment,
): RequirementEvaluationNode {
  if (!environment.indexes.versionCourses.has(expression.versionCourseId)) {
    return {
      type: expression.type,
      versionCourseId: expression.versionCourseId,
      satisfied: false,
      diagnostics: [unresolvedReference("VERSION_COURSE", expression.versionCourseId)],
    };
  }

  const completed = isCompleted(expression.versionCourseId, environment);
  const inProgress = environment.indexes.inProgressVersionCourseIds.has(
    expression.versionCourseId,
  );

  return {
    type: expression.type,
    versionCourseId: expression.versionCourseId,
    satisfied:
      expression.type === "COURSE_COMPLETED" ? completed : completed || inProgress,
    diagnostics: [],
  };
}

function evaluateMinimumTotalCredits(
  expression: Extract<RequirementExpression, { type: "MIN_TOTAL_CREDITS" }>,
  environment: EvaluationEnvironment,
): RequirementEvaluationNode {
  const actual = completedCourses(environment).reduce(
    (credits, versionCourse) => credits + versionCourse.credits,
    0,
  );

  return {
    type: expression.type,
    required: expression.credits,
    actual,
    satisfied: actual >= expression.credits,
    diagnostics: [],
  };
}

function evaluateMinimumComponentCredits(
  expression: Extract<RequirementExpression, { type: "MIN_COMPONENT_CREDITS" }>,
  environment: EvaluationEnvironment,
): RequirementEvaluationNode {
  if (!environment.indexes.components.has(expression.componentId)) {
    return {
      type: expression.type,
      componentId: expression.componentId,
      required: expression.credits,
      actual: 0,
      satisfied: false,
      diagnostics: [unresolvedReference("COMPONENT", expression.componentId)],
    };
  }

  const actual = completedCourses(environment).reduce((credits, versionCourse) => {
    const grouping = environment.indexes.groupings.get(versionCourse.groupingId);
    return grouping?.componentId === expression.componentId
      ? credits + versionCourse.credits
      : credits;
  }, 0);

  return {
    type: expression.type,
    componentId: expression.componentId,
    required: expression.credits,
    actual,
    satisfied: actual >= expression.credits,
    diagnostics: [],
  };
}

function evaluateMinimumGroupingCredits(
  expression: Extract<RequirementExpression, { type: "MIN_GROUPING_CREDITS" }>,
  environment: EvaluationEnvironment,
): RequirementEvaluationNode {
  if (!environment.indexes.groupings.has(expression.groupingId)) {
    return {
      type: expression.type,
      groupingId: expression.groupingId,
      required: expression.credits,
      actual: 0,
      satisfied: false,
      diagnostics: [unresolvedReference("GROUPING", expression.groupingId)],
    };
  }

  const actual = completedCourses(environment).reduce(
    (credits, versionCourse) =>
      versionCourse.groupingId === expression.groupingId
        ? credits + versionCourse.credits
        : credits,
    0,
  );

  return {
    type: expression.type,
    groupingId: expression.groupingId,
    required: expression.credits,
    actual,
    satisfied: actual >= expression.credits,
    diagnostics: [],
  };
}

function evaluateMinimumGroupingCourses(
  expression: Extract<RequirementExpression, { type: "MIN_GROUPING_COURSES" }>,
  environment: EvaluationEnvironment,
): RequirementEvaluationNode {
  if (!environment.indexes.groupings.has(expression.groupingId)) {
    return {
      type: expression.type,
      groupingId: expression.groupingId,
      required: expression.courseCount,
      actual: 0,
      satisfied: false,
      diagnostics: [unresolvedReference("GROUPING", expression.groupingId)],
    };
  }

  const actual = completedCourses(environment).filter(
    (versionCourse) => versionCourse.groupingId === expression.groupingId,
  ).length;

  return {
    type: expression.type,
    groupingId: expression.groupingId,
    required: expression.courseCount,
    actual,
    satisfied: actual >= expression.courseCount,
    diagnostics: [],
  };
}

function evaluateComposite(
  expression: Extract<RequirementExpression, { type: "ALL" | "ANY" | "AT_LEAST" }>,
  environment: EvaluationEnvironment,
): CompositeRequirementEvaluation {
  const children = expression.children.map((child) => evaluateNode(child, environment));
  const diagnostics: EvaluationDiagnostic[] = [];

  if (children.length === 0) {
    diagnostics.push({ code: "EMPTY_EXPRESSION", nodeType: expression.type });
  }

  if (expression.type === "ALL") {
    return {
      type: expression.type,
      satisfied: children.every((child) => child.satisfied),
      children,
      diagnostics,
    };
  }

  if (expression.type === "ANY") {
    return {
      type: expression.type,
      satisfied: children.some((child) => child.satisfied),
      children,
      diagnostics,
    };
  }

  const satisfiedChildCount = children.filter((child) => child.satisfied).length;
  if (expression.threshold > children.length) {
    diagnostics.push({
      code: "INVALID_THRESHOLD",
      threshold: expression.threshold,
      childCount: children.length,
    });
  }

  return {
    type: expression.type,
    threshold: expression.threshold,
    satisfiedChildCount,
    satisfied:
      children.length > 0 &&
      expression.threshold <= children.length &&
      satisfiedChildCount >= expression.threshold,
    children,
    diagnostics,
  };
}

function evaluateNode(
  expression: RequirementExpression,
  environment: EvaluationEnvironment,
): RequirementEvaluationNode {
  switch (expression.type) {
    case "EXTERNAL_COURSE_COMPLETED": {
      const known = environment.context.externalCourses?.some(course => course.id === expression.courseId) ?? false;
      return { type: expression.type, courseId: expression.courseId, satisfied: known && (environment.context.completedExternalCourseIds?.includes(expression.courseId) ?? false), diagnostics: known ? [] : [unresolvedReference("COURSE", expression.courseId)] };
    }
    case "COURSE_COMPLETED":
    case "COURSE_COMPLETED_OR_CONCURRENT":
      return evaluateCourseRequirement(expression, environment);
    case "MIN_TOTAL_CREDITS":
      return evaluateMinimumTotalCredits(expression, environment);
    case "MIN_COMPONENT_CREDITS":
      return evaluateMinimumComponentCredits(expression, environment);
    case "MIN_GROUPING_CREDITS":
      return evaluateMinimumGroupingCredits(expression, environment);
    case "MIN_GROUPING_COURSES":
      return evaluateMinimumGroupingCourses(expression, environment);
    case "ALL":
    case "ANY":
    case "AT_LEAST":
      return evaluateComposite(expression, environment);
  }
}

const createIndexes = createEvaluationIndexes;

export function evaluateRequirementExpression(
  expression: RequirementExpression,
  context: CurriculumEvaluationContext,
  trajectory: StudentTrajectory,
  evaluatedVersionCourseId?: VersionCourseId,
): RequirementEvaluationNode {
  return evaluateNode(expression, {
    context,
    indexes: createIndexes(context, trajectory),
    evaluatedVersionCourseId,
  });
}

export function collectEvaluationDiagnostics(
  evaluation: RequirementEvaluationNode,
): readonly EvaluationDiagnostic[] {
  const diagnostics = [...evaluation.diagnostics];
  if ("children" in evaluation) {
    for (const child of evaluation.children) {
      diagnostics.push(...collectEvaluationDiagnostics(child));
    }
  }
  return diagnostics;
}

export function collectBlockingEvaluations(
  evaluation: RequirementEvaluationNode,
): readonly RequirementEvaluationNode[] {
  if (evaluation.satisfied) {
    return [];
  }
  if (!("children" in evaluation)) {
    return [evaluation];
  }
  if (evaluation.type === "ANY" || evaluation.type === "AT_LEAST") {
    return [evaluation];
  }
  return evaluation.children.flatMap((child) => collectBlockingEvaluations(child));
}

export function evaluateVersionCourseEligibility(
  versionCourseId: VersionCourseId,
  context: CurriculumEvaluationContext,
  trajectory: StudentTrajectory,
): VersionCourseEligibilityEvaluation {
  return evaluateEligibilityWithIndexes(
    versionCourseId,
    context,
    createEvaluationIndexes(context, trajectory),
  );
}

/* Misma evaluación, con los índices ya preparados por el llamador. Existe para
   que la reconciliación no reconstruya el plan entero en cada una de las
   evaluaciones de su punto fijo. */
export function evaluateEligibilityWithIndexes(
  versionCourseId: VersionCourseId,
  context: CurriculumEvaluationContext,
  indexes: EvaluationIndexes,
): VersionCourseEligibilityEvaluation {
  const versionCourse = indexes.versionCourses.get(versionCourseId);
  if (!versionCourse) {
    const diagnostic = unresolvedReference("VERSION_COURSE", versionCourseId);
    return {
      versionCourseId,
      satisfied: false,
      diagnostics: [diagnostic],
    };
  }

  if (!versionCourse.requirements) {
    return {
      versionCourseId,
      satisfied: true,
      diagnostics: [],
    };
  }

  const requirementEvaluation = evaluateNode(versionCourse.requirements, {
    context,
    indexes,
    evaluatedVersionCourseId: versionCourseId,
  });

  return {
    versionCourseId,
    satisfied: requirementEvaluation.satisfied,
    requirementEvaluation,
    diagnostics: collectEvaluationDiagnostics(requirementEvaluation),
  };
}
