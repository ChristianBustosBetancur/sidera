# Estado de Sidera

**Rediseño de Vista Plan.** El propietario aprobó visualmente `feat/interactive-3d-redesign` (base `f878ba0`) y autorizó publicar la rama. La integración en `main` queda a cargo del propietario. La cabecera panorámica conserva sus cuatro geometrías y el progreso real. La vista previa local usa http://localhost:3108/. Queda pendiente medir el rendimiento en el dispositivo físico de referencia.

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
