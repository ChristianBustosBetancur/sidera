"use client";

import type {
  VersionCourse,
  VersionCourseId,
} from "@sidera/curriculum-domain";
import type { DerivedCourseState } from "@sidera/curriculum-engine";
import { historicalComputing, programs, type AcademicProgramData } from "../lib/programs";
import {
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  buildCurriculumGraph,
  type CourseEdge,
} from "../lib/curriculum-graph";
import {
  hasExceededDragThreshold,
  shouldSuppressClick,
} from "../lib/pointer-gestures";
import { useTrajectory } from "../lib/trajectory";
import styles from "./graph-view.module.css";
import editorial from "./editorial-view.module.css";
import { CourseInspector, MobileGraphSelection, courseStateLabels, revealCourseInspector } from "./course-inspector";
import { useDisplayMode } from "../lib/display-mode";
import { canvasPoint } from "../lib/display-geometry";
import { normalizeSearchText } from "../lib/explorer-filters";
import { GraphViewport, useMobileGraph, type GraphCameraHandle } from "../lib/graph-viewport";
import { ScrollToTop } from "../lib/scroll-to-top";

function createGraphView(data: AcademicProgramData) {
const { snapshot, coursesById, versionCoursesById } = data;
type Point = { x: number; y: number };
type EdgePosition = CourseEdge & { start: Point; end: Point };
type DragState = {
  pointerId: number;
  captureTarget: Element;
  startX: number;
  startY: number;
  scrollLeft: number;
  startScrollY: number;
  moved: boolean;
};

const DRAG_THRESHOLD = 5;
const graph = buildCurriculumGraph(snapshot.versionCourses);

function GroupingLegendItems() {
  return (
    <>
      {snapshot.groupings.map((grouping) => (
        <span key={grouping.id}>
          <i className={styles.groupingSwatch} data-grouping={grouping.id} />
          {grouping.name}
        </span>
      ))}
    </>
  );
}

function GraphCourseCard({
  versionCourse,
  state,
  selected,
  dimmed,
  setNodeRef,
  onSelect,
}: {
  versionCourse: VersionCourse;
  state: DerivedCourseState;
  selected: boolean;
  dimmed: boolean;
  setNodeRef: (element: HTMLElement | null) => void;
  onSelect: () => void;
}) {
  const course = coursesById.get(versionCourse.courseId);

  return (
    <article
      ref={setNodeRef}
      data-grouping={versionCourse.groupingId}
      className={`${styles.courseCard} ${styles[state.toLowerCase()]} ${selected ? styles.selected : ""} ${dimmed ? styles.dimmed : ""}`}
      onClick={onSelect}
      aria-current={selected ? "true" : undefined}
    >
      <button
        type="button"
        className={styles.courseSelector}
        onClick={(event) => {
          event.stopPropagation();
          onSelect();
        }}
        aria-label={`Enfocar relaciones de ${course?.name ?? versionCourse.academicCode}`}
      >
        <span className={styles.code}>{versionCourse.academicCode}</span>
        <strong>{course?.name ?? "Materia sin nombre"}</strong>
      </button>
      <div className={styles.facts}>
        <span>{versionCourse.credits} créditos</span>
        <span>{data.groupingsById.get(versionCourse.groupingId)?.completionRequirement ? "Modalidad de grado · elegir una" : versionCourse.mandatory ? "Obligatoria" : "Electiva"}</span>
        <span className={styles.stateBadge} data-state={state}>
          {courseStateLabels[state]}
        </span>
      </div>
    </article>
  );
}

function ProgramGraphView() {
  const { fullView } = useDisplayMode();
  const { states } = useTrajectory();
  const [selectedId, setSelectedId] = useState<VersionCourseId | null>(null);
  const [search, setSearch] = useState("");
  const [stateFilter, setStateFilter] = useState("");
  const mobile = useMobileGraph();
  const compact = useMobileGraph("(max-width: 900px)");
  const cameraRef = useRef<GraphCameraHandle>(null);
  const [edgePositions, setEdgePositions] = useState<EdgePosition[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const graphRegionRef = useRef<HTMLElement>(null);
  const inspectorRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  const nodeRefs = useRef(new Map<VersionCourseId, HTMLElement>());
  const dragStateRef = useRef<DragState | null>(null);
  const suppressNextClickRef = useRef(false);
  const matchingIds = useMemo(() => {
    const query = normalizeSearchText(search);
    if (!compact || (!query && !stateFilter)) return null;
    return new Set(snapshot.versionCourses.filter((course) => {
      const name = coursesById.get(course.courseId)?.name ?? "";
      const state = states.get(course.id) ?? "BLOCKED";
      return (!stateFilter || state === stateFilter)
        && (!query || normalizeSearchText(`${course.academicCode} ${name}`).includes(query));
    }).map((course) => course.id));
  }, [compact, search, stateFilter, states]);

  const coursesByGraphLevel = useMemo(() => {
    const result = new Map<number, VersionCourse[]>();
    for (const versionCourse of snapshot.versionCourses) {
      const level = graph.graphLevels.get(versionCourse.id) ?? 0;
      result.set(level, [...(result.get(level) ?? []), versionCourse]);
    }
    return [...result.entries()].sort(([left], [right]) => left - right);
  }, []);

  const relatedIds = useMemo(() => {
    const ids = new Set<VersionCourseId>();
    if (!selectedId) return ids;
    ids.add(selectedId);
    for (const edge of graph.edges) {
      if (edge.sourceId === selectedId) ids.add(edge.targetId);
      if (edge.targetId === selectedId) ids.add(edge.sourceId);
    }
    return ids;
  }, [selectedId]);

  const selectedVersionCourse = selectedId
    ? versionCoursesById.get(selectedId)
    : undefined;
  const selectedCourse = selectedVersionCourse
    ? coursesById.get(selectedVersionCourse.courseId)
    : undefined;
  const selectedState = selectedId
    ? (states.get(selectedId) ?? "BLOCKED")
    : undefined;
  const renderInspector = (close: () => void) => selectedVersionCourse && selectedState ? (
    <CourseInspector
      panelRef={inspectorRef}
      data={data}
      course={selectedVersionCourse}
      state={selectedState}
      edges={graph.edges}
      titleId="course-detail-title"
      onClose={close}
      blockUnavailableMarks
    />
  ) : null;

  const measureEdges = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const canvasRect = canvas.getBoundingClientRect();
    const scale = canvasRect.width / canvas.offsetWidth;
    const positions = graph.edges.flatMap((edge): EdgePosition[] => {
      const source = nodeRefs.current.get(edge.sourceId);
      const target = nodeRefs.current.get(edge.targetId);
      if (!source || !target) return [];
      const sourceRect = source.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      return [
        {
          ...edge,
          start: canvasPoint(sourceRect.right, sourceRect.top + sourceRect.height / 2, canvasRect.left, canvasRect.top, scale),
          end: canvasPoint(targetRect.left, targetRect.top + targetRect.height / 2, canvasRect.left, canvasRect.top, scale),
        },
      ];
    });
    setEdgePositions(positions);
  }, []);

  useLayoutEffect(() => {
    measureEdges();
    const canvas = canvasRef.current;
    if (!canvas) return;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    const observer = new ResizeObserver(() => {
      clearTimeout(timeout);
      timeout = setTimeout(measureEdges, 120);
    });
    observer.observe(canvas);
    return () => {
      clearTimeout(timeout);
      observer.disconnect();
    };
  }, [measureEdges, mobile, fullView]);

  const handlePointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    if (
      event.pointerType === "touch" ||
      (event.pointerType !== "mouse" && event.pointerType !== "pen") ||
      event.button !== 0
    ) {
      return;
    }

    const captureTarget = event.target;
    if (!(captureTarget instanceof Element)) return;

    suppressNextClickRef.current = false;
    dragStateRef.current = {
      pointerId: event.pointerId,
      captureTarget,
      startX: event.clientX,
      startY: event.clientY,
      scrollLeft: event.currentTarget.scrollLeft,
      startScrollY: window.scrollY,
      moved: false,
    };
    captureTarget.setPointerCapture(event.pointerId);
    setIsDragging(true);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType === "touch") return;

    const dragState = dragStateRef.current;
    if (!dragState || dragState.pointerId !== event.pointerId) return;

    const deltaX = event.clientX - dragState.startX;
    const deltaY = event.clientY - dragState.startY;
    if (hasExceededDragThreshold(deltaX, deltaY, DRAG_THRESHOLD)) {
      dragState.moved = true;
    }

    event.preventDefault();
    event.currentTarget.scrollLeft = dragState.scrollLeft - deltaX;
    window.scrollTo(window.scrollX, dragState.startScrollY - deltaY);
  };

  const finishDrag = (
    event: ReactPointerEvent<HTMLElement>,
    suppressClick: boolean,
  ) => {
    if (event.pointerType === "touch") return;

    const dragState = dragStateRef.current;
    if (!dragState || dragState.pointerId !== event.pointerId) return;

    suppressNextClickRef.current = shouldSuppressClick(
      dragState.moved,
      suppressClick,
    );
    dragStateRef.current = null;
    if (dragState.captureTarget.hasPointerCapture(event.pointerId)) {
      dragState.captureTarget.releasePointerCapture(event.pointerId);
    }
    setIsDragging(false);
  };

  return (
    <main
      className={`${styles.page} ${editorial.scope} sm-graph`}
      data-program={data.id}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || selectedId === null) return;
        event.preventDefault();
        setSelectedId(null);
      }}
    >
      {/* Solo el nombre de la herramienta: universidad, acuerdo, procedencia y
          estado del plan ya viven en la barra global de contexto, y la leyenda
          de abajo explica cómo leer el grafo. */}
      <header className={`${styles.header} sm-graph-head`}>
        <h1 className={editorial.title}>Mapa de <em>Prerrequisitos</em></h1>
      </header>

      {!compact && renderInspector(() => setSelectedId(null))}

      <section className={`${styles.controls} sm-graph-legend`} aria-label="Leyenda e instrucciones">
        <div className={styles.legend}>
          <span><i className={styles.solidLine} /> Prerrequisito</span>
          <span><i className={styles.dashedLine} /> Correquisito</span>
        </div>
        <div className={styles.groupingLegend}>
          <p className={styles.groupingLegendLabel}>Agrupaciones curriculares</p>
          <div className={styles.groupingList}>
            <GroupingLegendItems />
          </div>
        </div>
        <details className={styles.groupingLegendMobile}>
          <summary>Agrupaciones curriculares</summary>
          <div className={styles.groupingList}>
            <GroupingLegendItems />
          </div>
        </details>
        <p>
          Selecciona una materia para destacar sus relaciones directas. Vuelve a
          seleccionarla para limpiar el foco.
        </p>
      </section>

      {compact && (
        <form role="search" className="sm-search sm-map-search" onSubmit={(event) => {
          event.preventDefault();
          const id = matchingIds?.values().next().value;
          if (!id) return;
          setSelectedId(id);
          const node = nodeRefs.current.get(id);
          if (node) requestAnimationFrame(() => cameraRef.current?.reveal(node));
        }}>
          <input type="search" aria-label="Buscar asignatura" placeholder="Buscar asignatura…" value={search} onChange={(event) => { setSearch(event.target.value); setSelectedId(null); }} />
          <select aria-label="Filtrar por estado" value={stateFilter} onChange={(event) => { setStateFilter(event.target.value); setSelectedId(null); }}>
            <option value="">Estado</option>
            {Object.entries(courseStateLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          {matchingIds && <output>{matchingIds.size === 1 ? "1 coincidencia" : `${matchingIds.size} coincidencias`}</output>}
        </form>
      )}

      <div className={`${styles.graphNavigation} sm-graph-navigation`}>
        <p className={styles.dragHint}>Arrastra para explorar el grafo.</p>
        {selectedId && !mobile ? <button type="button" onClick={() => revealCourseInspector(inspectorRef.current)} aria-label={`Ver ficha de ${selectedCourse?.name ?? selectedVersionCourse?.academicCode}`}>Ver ficha</button> : null}
        {selectedId ? (
          <button
            type="button"
            className={styles.exitFocusButton}
            onClick={() => setSelectedId(null)}
          >
            Salir del foco
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => {
            if (mobile) { cameraRef.current?.reset(); return; }
            const graphRegion = graphRegionRef.current;
            if (!graphRegion) return;
            graphRegion.scrollLeft = 0;
            const graphTop = graphRegion.getBoundingClientRect().top + window.scrollY;
            const chromeHeight = document.querySelector("[data-sticky-chrome]")?.getBoundingClientRect().height ?? 0;
            window.scrollTo(0, Math.max(0, graphTop - chromeHeight - 16));
          }}
        >
          Volver al inicio
        </button>
      </div>

      {graph.cycles.length > 0 ? (
        <section className={styles.graphError} role="alert">
          <strong>Se detectaron relaciones cíclicas en los datos.</strong>
          {graph.cycles.map((cycle, index) => (
            <p key={index}>
              {cycle
                .map((id) => versionCoursesById.get(id)?.academicCode ?? id)
                .join(" → ")}
            </p>
          ))}
        </section>
      ) : null}

      <div className={styles.graphWorkspace}>
        <GraphViewport
            compact={compact}
            selection={selectedVersionCourse && selectedCourse && (
              <MobileGraphSelection key={selectedVersionCourse.id} name={selectedCourse.name} code={selectedVersionCourse.academicCode} onClear={() => setSelectedId(null)}>
                {renderInspector}
              </MobileGraphSelection>
            )}
          directCamera mobile={mobile} fullView={fullView} frame="all-columns" cameraRef={cameraRef} regionRef={graphRegionRef} contentRef={canvasRef}
          details={selectedId ? <button type="button" onClick={() => revealCourseInspector(inspectorRef.current)} aria-label={`Ver ficha de ${selectedCourse?.name ?? selectedVersionCourse?.academicCode}`}>Ver ficha</button> : null}
          className={`${styles.graphRegion} ${isDragging ? styles.dragging : ""}`}
          aria-label="Grafo curricular"
          tabIndex={0}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={(event) => finishDrag(event, true)}
          onPointerCancel={(event) => finishDrag(event, false)}
          onClickCapture={(event) => {
            if (!suppressNextClickRef.current) return;
            suppressNextClickRef.current = false;
            event.preventDefault();
            event.stopPropagation();
          }}
          onClick={(event) => {
            if (
              event.target instanceof Element &&
              event.target.closest("article")
            ) {
              return;
            }
            setSelectedId(null);
          }}
        >
          <div className={styles.canvas} ref={canvasRef} data-full-view={fullView} >
            <svg className={styles.edges} aria-hidden="true">
              {edgePositions.map((edge, index) => {
                const focused =
                  selectedId === edge.sourceId || selectedId === edge.targetId;
                const middle = (edge.start.x + edge.end.x) / 2;
                const path = `M ${edge.start.x} ${edge.start.y} C ${middle} ${edge.start.y}, ${middle} ${edge.end.y}, ${edge.end.x} ${edge.end.y}`;
                return (
                  <g
                    key={`${edge.sourceId}-${edge.targetId}-${edge.type}-${index}`}
                  >
                    <path
                      d={path}
                      className={`${edge.type === "COREQUISITE" ? styles.corequisiteEdge : styles.prerequisiteEdge} ${selectedId && !focused ? styles.edgeDimmed : ""} ${focused ? styles.edgeFocused : ""} ${focused && edge.type === "PREREQUISITE" ? (edge.targetId === selectedId ? styles.edgePrior : styles.edgeNext) : ""}`}
                    />
                    {focused && edge.type === "PREREQUISITE" && <path d={path} pathLength={100} className={editorial.edgeFlow} />}
                  </g>
                );
              })}
            </svg>

            <div className={`${styles.columns} sm-map-columns`}>
              {coursesByGraphLevel.map(([level, versionCourses]) => (
                <section
                  className={`${styles.levelColumn} sm-map-column`}
                  key={level}
                  aria-labelledby={`graph-level-${level}`}
                >
                  <h2 id={`graph-level-${level}`}>Nivel del grafo {level}</h2>
                  <p>{versionCourses.length} materias</p>
                  <div className={styles.nodes}>
                    {versionCourses.map((versionCourse) => (
                      <GraphCourseCard
                        key={versionCourse.id}
                        versionCourse={versionCourse}
                        state={states.get(versionCourse.id) ?? "BLOCKED"}
                        selected={selectedId === versionCourse.id}
                        dimmed={
                          selectedId !== null
                            ? !relatedIds.has(versionCourse.id)
                            : matchingIds !== null && !matchingIds.has(versionCourse.id)
                        }
                        setNodeRef={(element) => {
                          if (element) {
                            nodeRefs.current.set(versionCourse.id, element);
                          } else {
                            nodeRefs.current.delete(versionCourse.id);
                          }
                        }}
                        onSelect={() =>
                          setSelectedId(
                            selectedId === versionCourse.id
                              ? null
                              : versionCourse.id,
                          )
                        }
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </div>
        </GraphViewport>


      </div>
      <ScrollToTop />
    </main>
  );
}

return ProgramGraphView;
}

const views = new Map([...programs, historicalComputing].map(program => [program.snapshot.planVersion.id, createGraphView(program)]));
export function GraphView() {
  const { program } = useTrajectory();
  const View = views.get(program.snapshot.planVersion.id)!;
  return <View />;
}
