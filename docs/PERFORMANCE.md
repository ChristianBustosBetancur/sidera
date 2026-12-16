# PERFORMANCE.md — Rendimiento

## Dispositivo de referencia

Samsung J6 Prime (o equivalente: gama baja, RAM limitada, GPU débil) es el criterio real de aceptación de rendimiento. Si una función no funciona razonablemente bien en ese dispositivo, no cumple el estándar de rendimiento del producto.

## Modo rendimiento

Un modo específico para hardware limitado sigue pendiente. Vista completa es un modo de presentación existente.

## Reglas

- El 3D es opcional y se carga solo como mejora progresiva; nunca bloquea la carga ni el uso funcional de la app.
- El JavaScript inicial debe mantenerse limitado; funcionalidad no esencial se carga de forma diferida (lazy loading).
- Evitar efectos visuales permanentes/continuos (animaciones en loop, partículas constantes) que consuman batería o CPU sin aportar valor funcional.
- La navegación y los cálculos curriculares (progreso, desbloqueos, prerrequisitos) deben ejecutarse localmente en el dispositivo y ser rápidos incluso sin conexión de red rápida.

## Decisiones vigentes que afectan al rendimiento

Estas son decisiones tomadas, no mediciones. Los presupuestos medibles siguen pendientes.

- La navegación global —barra lateral, panel lateral táctil y su colapso— se resuelve con React y CSS, sin dependencias externas de interfaz.
- La barra de contexto permanece visible mediante `position: sticky`, sin escuchar eventos de desplazamiento.
- Los filtros de Trayectoria Curricular no eliminan nodos del DOM ni recalculan el layout del plan: solo cambian la presentación, de modo que filtrar no dispara un reflujo de la estructura.
- Los destinos directos de las materias encontradas se derivan recorriendo una sola vez las relaciones ya existentes, sin recorridos transitivos.
- La búsqueda y su lista de sugerencias se resuelven localmente sobre el plan cargado, sin librería externa ni peticiones de red.
- La página conserva el desplazamiento nativo fuera de la cámara. La región del grafo gestiona panorámica y pinch propios. Reutiliza [GraphViewport](../apps/web/lib/graph-viewport.tsx). Durante el gesto, la cámara aplica transformaciones al lienzo sin recalcular el layout curricular.
- Las barras de Plan comparten transiciones de ancho y un efecto de gradiente. Sus estilos desactivan movimiento con prefers-reduced-motion. Evita añadir efectos continuos sin comprobar su coste en el dispositivo de referencia.

## Pendiente futuro

Definir presupuestos de rendimiento medibles (tamaño de bundle, tiempo de interactividad, FPS mínimo en modo rendimiento, etc.) en una tarea posterior. No se definen en este documento.
