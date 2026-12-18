# DOMAIN.md — Conceptos del dominio curricular

Este documento define el vocabulario conceptual del dominio. No define esquema SQL ni estructura de tablas.

## Universidad

Institución que agrupa programas académicos y mantiene un catálogo compartido de materias.

## Programa académico

Programa perteneciente a una universidad que puede tener uno o varios planes curriculares.

## Plan curricular

Conjunto completo de materias, agrupaciones y reglas que conforman una carrera.

## Versión de plan

Instantánea de un plan curricular en un momento dado. Las versiones publicadas son inmutables (ver `docs/ARCHITECTURE.md`). Una corrección genera una nueva versión, nunca modifica una existente.

## Materia

Unidad curricular cursable, con créditos, prerrequisitos y correquisitos propios.

La pertenencia institucional sigue `University → Course`, mientras que la jerarquía curricular sigue `University → AcademicProgram → CurriculumPlan → PlanVersion`.

`Course` es la identidad institucional compartida de una materia. `VersionCourse` representa su participación contextual en una `PlanVersion`: conserva código académico, créditos, agrupación y requisitos. Por ello, dos `VersionCourse` con el mismo `CourseId` pueden tener requisitos diferentes.

## Agrupación

Conjunto de materias organizadas bajo un criterio común (por ejemplo, área temática o ciclo), usado para estructurar la visualización y las reglas del plan.

## Prerrequisito

Materia (o condición) que debe cumplirse **antes** de poder cursar otra materia.

## Requisito externo de asignatura

Exige la aprobación de una identidad institucional (`CourseId`) que no forma
parte del catálogo interno del plan. El estudiante puede registrar su
cumplimiento por separado; ese hecho no añade créditos ni una materia ficticia
al plan. En seguimiento conjunto puede reflejar la aprobación del mismo curso
en otro programa, siempre mediante una correspondencia verificada.

## Correquisito

Materia que debe cursarse **en simultáneo** (o ya estar aprobada) junto con otra.

## Requisitos por créditos

Condición de desbloqueo basada en una cantidad mínima de créditos aprobados, en lugar de (o además de) materias específicas.

## Estado académico de una materia

Estado de una materia para un estudiante concreto: bloqueada, disponible, en curso, aprobada.

## Progreso

Medida del avance del estudiante frente a un plan curricular (versión específica), derivada de sus materias y de las reglas del plan.

Solo los créditos de materias **aprobadas** cuentan como progreso satisfecho. Una materia **en curso** todavía no lo es: sus créditos se contabilizan aparte y no forman parte del avance satisfecho. La distinción se mantiene en todo el sistema, incluida la presentación.

## Reconciliación de la trayectoria

Editar la trayectoria puede dejar otras materias marcadas sin sustento académico. Sidera distingue dos situaciones con políticas distintas.

**Materias en curso.** Describen el presente del estudiante, así que deben satisfacer sus requisitos bajo la trayectoria resultante. Si dejan de hacerlo se retiran automáticamente, y esa retirada puede arrastrar a otras materias en curso.

**Materias aprobadas.** Describen el historial y **no se retiran nunca de forma automática**. La trayectoria es un conjunto sin orden temporal: no registra semestres ni fechas, de modo que no puede distinguirse si el estudiante cursó una materia antes de perder ese requisito o si simplemente está corrigiendo su historial. Retirarla sería una conclusión más fuerte de lo que el modelo puede justificar. Cuando una materia aprobada deja de ser elegible bajo la foto actual, la incoherencia queda detectada internamente; hoy no interrumpe al estudiante, porque no hay ninguna decisión que deba tomar: nada se retira.

Los estados disponible y bloqueada no participan: son derivados y se recalculan solos.

## Progreso proyectado

Avance que resultaría si el estudiante aprobara todo lo que tiene en curso. Es una proyección explícita y separada del progreso satisfecho; nunca lo sustituye.

## Doble Titulación y Libre Elección

- Doble Titulación es seguimiento personal. La carrera de origen y el plan simulado conservan sus propios requisitos y créditos. Solo se comparten identidades verificadas. El requisito externo 3007744 cuenta como cumplimiento, sin créditos en Matemáticas.
- Con el vínculo activo, una matrícula compartida En curso se conserva en el plan simulado durante la reconciliación. Si resulta inelegible, se advierte. Los correquisitos concurrentes se evalúan sobre la trayectoria que conserva esa matrícula. Tras desactivar, se mantienen las marcas existentes y las ediciones posteriores usan la reconciliación ordinaria.
- Cada agrupación reserva cupo para las obligatorias. Los excedentes optativos y los créditos declarados manualmente alimentan la estimación de Libre Elección del plan, hasta su límite. Los registros manuales son propios del plan, no se sincronizan y no sirven para desbloquear requisitos del catálogo. En curso solo contribuye a la proyección.
- El avance general incorpora esa estimación. Los [límites normativos y fuentes pendientes](curriculum-sources/doble-titulacion-y-libre-eleccion.md) definen qué se puede afirmar sobre reconocimiento oficial.

## Modalidades de Trabajo de Grado en Computación

El acuerdo de 2026 exige 8 créditos en la agrupación. Aprobar Trabajo de grado o Cursos de posgrado satisface la misma exigencia. Cada modalidad requiere 34 créditos disciplinares aprobados. Cuando se registran ambas, se conservan sus estados y se reconoce una sola vez la exigencia en el progreso, la proyección y los cálculos por créditos. Una modalidad no ayuda a desbloquear la otra.

## Snapshot

Representación autocontenida de una versión de plan para el cliente. Conserva el estado de la versión, incluido Borrador. La inmutabilidad de una versión publicada se rige por [Arquitectura](ARCHITECTURE.md).

## Nota

El diseño del esquema de base de datos definitivo se abordará en una tarea futura, no en este documento.
