# Estado de Sidera

El [Acuerdo 0011 de 2026](curriculum-sources/acuerdo-0011-2026-computacion.md) está integrado en `main`. En `codex/simplify-curriculum-transition`, los historiales compatibles de 2024 pasan automáticamente a 2026. Las coincidencias y discrepancias siguen requiriendo revisión y confirmación. El propietario gestiona la integración desde GitHub.

Validación de la simplificación: lint, tipos, build y 383 pruebas correctas. Los casos nuevos cubren altas sin historial, traslado automático, idempotencia, fallo de guardado y confirmación ante coincidencias o discrepancias. La revisión anterior comprobó las tres vistas en ambas carreras a 1440 y 390 px.

- **Entorno de diseño:** Frontend Design conserva la licencia Apache 2.0 y los archivos del [commit de Anthropic `c82f95b`](https://github.com/anthropics/skills/tree/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/frontend-design). [Sidera Design](../.agents/skills/sidera-design/SKILL.md) recoge los criterios visuales del proyecto.
- **Validación:** Codex detectó ambas skills en el ámbito del repositorio y pudo listar las herramientas del MCP oficial de Figma con la sesión OAuth local existente. Para conectar otro equipo, sigue las [instrucciones de Figma para Codex](https://developers.figma.com/docs/figma-mcp-server/remote-server-installation/#codex).

El [alcance actual](PRODUCT.md), las [ideas futuras](futuras-funcionalidades.md)
y los [hallazgos técnicos](KNOWN_ISSUES.md) se mantienen en sus propios documentos.
Las decisiones sobre excedentes hacia Libre Elección, créditos de optativas
de Matemáticas y modalidad de posgrado de Trabajo de Grado en Matemáticas siguen pendientes
de [verificación de fuentes](curriculum-sources/). Cualquier cambio académico
requiere un pliego y la aprobación correspondiente.
