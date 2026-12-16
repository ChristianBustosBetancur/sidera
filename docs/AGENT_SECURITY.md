# AGENT_SECURITY.md — Seguridad operativa para agentes

## Reglas para agentes (Claude y Codex)

- No usar credenciales de producción en agentes, bajo ninguna circunstancia.
- No guardar secretos (API keys, tokens, contraseñas, connection strings) en el repositorio, ni en código ni en archivos de configuración versionados.
- No ejecutar acciones destructivas automáticas (borrado de datos, drop de tablas, force push, etc.) sin aprobación humana explícita.
- Los despliegues manuales y las publicaciones en producción requieren aprobación humana explícita. Los Preview automáticos siguen la regla de [AGENTS.md](../AGENTS.md).

## Principios

- **Mínimo privilegio**: cada agente y cada credencial debe tener solo el acceso estrictamente necesario para la tarea activa.
- **Separación desarrollo/producción**: los entornos de desarrollo y producción deben mantenerse aislados; nunca se prueban cambios directamente contra producción.
- **Revisión humana**: toda acción de alto impacto (migraciones, publicación de versiones curriculares, cambios de infraestructura, despliegues) requiere revisión y aprobación humana explícita antes de ejecutarse.


## Entorno y Git

- Trabaja únicamente en el directorio autorizado del proyecto, `D:\Dev\sidera`. Antes de acceder fuera, pide autorización explícita para la ruta y el propósito. No leas secretos, credenciales ni archivos `.env` reales.
- Preserva `.claude/settings.json`, `.claude/launch.json`, `.agent/**`, los `apps/*/next-env.d.ts` y cualquier cambio local ajeno. Antes de cambiar de rama o ejecutar herramientas que generen archivos, comprueba el estado y evita sobrescribirlos.
- Prepara archivos concretos. Evita stage masivo, stash automático, reset destructivo, limpieza y force push. Publica ramas o abre PR solo dentro de la autorización de la tarea. La integración en main y el despliegue a producción requieren aprobación humana explícita.
- Instala dependencias o inicializa servicios solo si la tarea lo autoriza. Para entornos y Preview, consulta [Despliegues](DEPLOYMENT.md).
