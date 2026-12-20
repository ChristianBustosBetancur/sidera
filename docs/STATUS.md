# Estado de Sidera

**Adaptación móvil** (`feat/editorial-mobile-ui`, base `26ab397`). Diseño aprobado por el propietario. El PR #27 dejó la unificación editorial en `main`. La capa móvil aporta progreso junto al logotipo, navegación inferior y Vista Plan con cabecera panorámica compacta y tarjetas con figura lateral. Mapa y Trayectoria conservan sus datos y trazados, abren la ficha por separado del foco y comparten el desplazamiento nativo de página y la cámara de Vista completa.

Validación: demo del ZIP, 385 pruebas, lint, tipos y build web. Chromium aislado revisó las tres vistas en los dos programas a 360, 375, 390, 430 y 768 px, orientación horizontal y escritorio. Se verificaron la búsqueda, la ficha, el retorno arriba, el scroll vertical y el pan y pinch de ambos grafos, incluido pan a 3×. Vista previa con recarga automática en http://localhost:3108/. El propietario gestiona el PR y la integración. Queda pendiente medir el rendimiento en el dispositivo físico de referencia.

**Unificación editorial** (`feat/editorial-ui-unification`, base `150935d`). Diseño final aprobado por el propietario. Las tres vistas comparten navegación y progreso persistente al desplazar. Mapa y Trayectoria comparten un inspector horizontal con una figura interactiva por selección y animan los prerrequisitos directos en foco. Trayectoria usa medallones mates de 66 px con el área táctil original y sin etiquetas de nivel. Vista Plan conserva las 105 figuras y el carrusel de seis formas.

Validación de cierre: 384 pruebas de Vitest, lint, tipos, build de web y revisión del diff. Chromium aislado verificó ambos programas, el progreso y el inspector, los gestos de cámara en ambos grafos en móvil emulado y la alineación de las conexiones con los medallones reducidos en escritorio y con zoom móvil. Vista previa local en http://localhost:3108/. El propietario gestiona el PR y la integración.

**Refinamiento de movimiento** (`feat/spatial-motion-refinement`, base `b08cc5c`). El propietario aprobó el resultado visual y autorizó publicar la rama. Los perfiles de `Sidera_Motion_Update.zip` animan las 105 figuras, incluidos los objetos de los 12 personajes. La cabecera cambia entre seis formas cada cinco segundos de actividad visible y ofrece flechas, puntos y pausa compartida con las tarjetas. Vista previa con recarga automática en http://localhost:3108/. Queda pendiente medir el rendimiento en el dispositivo físico de referencia.

Validación de esta fase: 384 pruebas de Vitest, lint, tipos, build, pruebas del ZIP contra los motores integrados y demo autónoma. Chromium aislado comprobó avance automático, navegación manual, pausa, movimiento reducido, rotación y desplazamiento táctiles, suspensión y conservación del historial.

**Rediseño de Vista Plan.** El PR #25 integró el rediseño panorámico, el progreso académico real y el catálogo visual de Computación y Matemáticas.

**Catálogo visual 105.** La cobertura coincide con los 105 códigos vigentes: 12 personajes, 87 esculturas y las seis figuras originales. Las 99 nuevas comparten un runtime Canvas 2D en `apps/web/app/course-objects/catalog/`, cargan cerca del viewport y liberan el búfer fuera de él. Los 36 retratos en `apps/web/public/sidera/portraits/` se solicitan por perspectiva.

Validación reutilizada para el cierre: 384 pruebas de Vitest, suite del ZIP contra el runtime integrado, lint, tipos y build de web. Chromium aislado comprobó ambas carreras, las geometrías de cabecera, los retratos bajo demanda, teclado, tacto y suspensión con conservación del estado. En la integración de las seis figuras originales también se comprobó la alternativa sin Canvas. Los originales y scripts locales viven en `node_modules/sidera-3d-reference/`.

El [Acuerdo 0011 de 2026](curriculum-sources/acuerdo-0011-2026-computacion.md) está en `main`. El PR #24 activa el traslado automático de historiales compatibles de 2024. Las coincidencias y discrepancias requieren confirmación.

- **Entorno de diseño:** Frontend Design conserva la licencia Apache 2.0 y los archivos del [commit de Anthropic `c82f95b`](https://github.com/anthropics/skills/tree/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/frontend-design). [Sidera Design](../.agents/skills/sidera-design/SKILL.md) recoge los criterios visuales del proyecto.
- **Validación:** Codex detectó ambas skills en el ámbito del repositorio y pudo listar las herramientas del MCP oficial de Figma con la sesión OAuth local existente. Para conectar otro equipo, sigue las [instrucciones de Figma para Codex](https://developers.figma.com/docs/figma-mcp-server/remote-server-installation/#codex).

El [alcance actual](PRODUCT.md), las [ideas futuras](futuras-funcionalidades.md)
y los [hallazgos técnicos](KNOWN_ISSUES.md) se mantienen en sus propios documentos.
Las decisiones sobre excedentes hacia Libre Elección, créditos de optativas
de Matemáticas y modalidad de posgrado de Trabajo de Grado en Matemáticas siguen pendientes
de [verificación de fuentes](curriculum-sources/). Cualquier cambio académico
requiere un pliego y la aprobación correspondiente.
