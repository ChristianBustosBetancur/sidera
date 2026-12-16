# Sidera

Sidera es un producto en desarrollo para estudiantes que necesitan explorar y entender su plan curricular: qué materias existen, cómo se relacionan y qué pueden cursar según su progreso.

## Funcionalidades

Explora Ciencias de la Computación y Matemáticas de la UNAL, sede Medellín. El selector conserva el programa activo y el seguimiento se guarda localmente por plan. La opción Doble Titulación vincula marcas compartidas como simulación personal. Plan permite declarar asignaturas de Libre Elección.

- **Plan** (`/`) muestra materias, requisitos y progreso por créditos.
- **Mapa de Prerrequisitos** (`/grafo`) permite explorar relaciones directas y consultar fichas.
- **Trayectoria Curricular** (`/explorar`) presenta el recorrido como grafo con búsqueda, filtros y fichas.

Consulta el [alcance del producto](docs/PRODUCT.md) y el [estado del proyecto](docs/STATUS.md).

## Ejecutar Sidera

Requisitos:

- Node.js 24.x.
- pnpm 11.x; la versión exacta está fijada por el campo `packageManager` de `package.json`.

Instala las dependencias:

```bash
pnpm install
```

En un checkout limpio, compila sus dependencias locales antes de iniciar la aplicación para estudiantes:

```bash
pnpm --filter 'web^...' build
pnpm --filter web dev
```

Inicia el panel administrativo:

```bash
pnpm --filter admin dev
```

El panel administrativo es todavía una página placeholder. `pnpm dev` inicia ambas aplicaciones mediante Turborepo; como usan `next dev` sin un puerto explícito, la segunda toma un puerto alternativo de forma no determinista. Para fijar el panel administrativo en el puerto 3001, usa:

```bash
pnpm --filter admin dev -- --port 3001
```

## Desarrollo

Sidera utiliza un workflow supervisado para validar los cambios antes de integrarlos.

Ejecuta las validaciones por separado:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Para contribuir, lee [AGENTS.md](AGENTS.md). La [arquitectura](docs/ARCHITECTURE.md) describe los módulos y dónde se mantiene cada decisión. La licencia está en [LICENSE](LICENSE).
