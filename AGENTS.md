# AGENTS.md — Trabajo en Sidera

1. Consulta [STATUS](docs/STATUS.md), `git status --short`, la rama y el último commit. Para retomar, contrasta el estado con Git y el PR. La tarea solicitada define el alcance. Si existe una TASK activa, lee su pliego en [docs/tasks](docs/tasks/).
2. Lee solo lo necesario. Usa [Arquitectura](docs/ARCHITECTURE.md) para módulos, [Dominio](docs/DOMAIN.md) para reglas académicas, [Producto](docs/PRODUCT.md) para alcance, [Rendimiento](docs/PERFORMANCE.md) para UI y [Seguridad](docs/AGENT_SECURITY.md) antes de operaciones restringidas.
3. Busca implementaciones y contratos existentes. Reutilízalos y evita abstracciones, archivos, dependencias y refactors innecesarios. Mantén el cambio en el alcance autorizado. Consulta al propietario si una decisión académica, arquitectónica o de seguridad importante sigue abierta.
4. Ejecuta comprobaciones específicas al desarrollar. Antes de cerrar, ejecuta las validaciones correspondientes y `git diff --check`. Para cambios funcionales, el conjunto de CI es lint, typecheck, test y build. Conserva las comprobaciones pertinentes de accesibilidad, seguridad y rendimiento. Evita repetir análisis o pruebas sin motivo.
5. Revisa el diff antes de publicar y aplica la [política del runner](docs/AGENT_REVIEW_POLICY.md) cuando uses una TASK formal. Actualiza STATUS si cambian el progreso, un bloqueo, una decisión o el próximo paso. Entrega un resumen breve y termina la tarea.

## Responsabilidades y trabajo en paralelo

- Frontend se ocupa de vistas e interacción en `apps/`. El motor y los contratos viven en `packages/curriculum-*`, sin depender de React o Next.js. Valida contratos en curriculum-schema y cubre cambios de dominio con Vitest.
- Datos académicos mantiene snapshots y trazabilidad de fuentes. Revisión contrasta el diff con el alcance, las pruebas y las fuentes pertinentes.
- Asigna archivos y responsabilidades antes de trabajar en paralelo. Usa ramas separadas para tareas distintas y worktrees si conviene. Evita editar los mismos archivos simultáneamente. Cada regla debe tener un dueño y una fuente de verdad.
- Usa stage explícito y revisa el diff preparado. Sigue los límites de [seguridad y Git](docs/AGENT_SECURITY.md).

## Cierre y publicación

- Cuando el propietario autorice el cierre y la publicación, ejecuta las validaciones, crea los commits y haz push de la rama autorizada. Entrega el enlace de comparación hacia `main`, el título y la descripción del PR.
- El propietario gestiona los PR y los merges desde GitHub. El agente no usa el navegador personal ni el control de la computadora para gestionar GitHub y no solicita acceso al navegador para estas operaciones.
- El propietario realiza los despliegues manuales y las publicaciones en producción. Los Preview automáticos de Vercel están permitidos con el push autorizado. Consulta [Despliegues](docs/DEPLOYMENT.md) para verificar su estado.
