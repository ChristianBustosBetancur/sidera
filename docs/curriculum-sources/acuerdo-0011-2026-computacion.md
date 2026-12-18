# Ciencias de la Computación, Sede Medellín — Acuerdo 0011 de 2026

El Consejo de la Facultad de Ciencias aprobó la modificación en el Acta 026 del 4 de noviembre. La copia del Régimen Legal suministrada indica expedición el 20 y entrada en vigencia el 25 de noviembre de 2026. El artículo 2 deroga el Acuerdo 0018 de 2024. SHA-256 del PDF de seis páginas: `5ef85581b1a9e0eed60a6c02aa8e67c437ae9defb4848d9e3358b4bd787bcd32`.

## Contraste con el catálogo implementado

Se compararon las ocho tablas del artículo 1 y su transcripción con las 60 asignaturas del [snapshot de 2024](../../packages/curriculum-snapshot/src/data/unal-cs-2024-official/index.ts) y su [fuente histórica](acuerdo-0018-2024-materias.md). Las 60 siguen representadas. Coinciden créditos, obligatoriedad, agrupación y dependencias de esas 60, con la discrepancia de identificación indicada abajo. Los dos correquisitos siguen siendo Cálculo en varias variables para Matemáticas especiales y Ecuaciones diferenciales para Análisis numérico.

| Agrupación | Créditos obligatorios + optativos exigidos | Altas optativas |
|---|---:|---:|
| Matemáticas | 40 + 4 | 0 |
| Ciencias Naturales y Estadística | 4 + 4 | 1 |
| Programación | 9 + 0 | 0 |
| Algoritmos y Computación | 12 + 7 | 3 |
| Computación Científica | 8 + 8 | 0 |
| Sistemas de Cómputo | 0 + 6 | 3 |
| Computación Aplicada | 0 + 7 | 2 |
| Trabajo de Grado | 8 + 0 | 0 |

Fundamentación exige 61 créditos (53 obligatorios y 8 optativos), Formación Disciplinar o Profesional exige 56 (28 y 28) y Libre Elección exige 29. Las nuevas opciones amplían la oferta en 32 créditos. El total exigido sigue siendo 146.

| Agrupación | Código | Asignatura optativa | Créditos | Prerrequisitos (todos) |
|---|---|---|---:|---|
| Ciencias Naturales y Estadística | 3006918 | Análisis de regresión | 4 | 3006929 |
| Algoritmos y Computación | 3010931 | Teoría de la información | 4 | 1000006-M y 3006934 |
| Algoritmos y Computación | 3011474 | Geometría computacional | 4 | 3010392 |
| Algoritmos y Computación | 3011475 | Algoritmos aleatorios | 4 | 3010392 |
| Sistemas de Cómputo | 3011365 | Introducción a la arquitectura de computadores | 3 | 3007741 y 3010390 |
| Sistemas de Cómputo | 3011093 | Computación paralela | 3 | 3007741 |
| Sistemas de Cómputo | 3010121 | Computación en la nube | 3 | 3007741 |
| Computación Aplicada | 3011035 | Introducción a la minería de datos | 4 | 3006929 |
| Computación Aplicada | 3011476 | Ciencia de datos en producción | 3 | 3006929 y 3011063 |

Las nueve altas carecen de correquisitos. Ninguno de sus códigos figura en el snapshot de Matemáticas ni entre las correspondencias verificadas. El parecido temático entre asignaturas no acredita equivalencia.

### Diferencias de identificación y Trabajo de Grado

- **Fundamentos de análisis.** En la página 2 la fila titular dice `301389`. Introducción al análisis real, Análisis numérico y Programación no lineal citan `3010389`, que coincide con la fuente y la identidad implementada de 2024. Conservar esa identidad y registrar la lectura literal del PDF. Una corrección normativa corresponde a la Universidad.
- **Combinatoria intermedia** (`3011247`). En 2024 figura «Combinatoria Intermedia». Solo cambia la mayúscula del segundo término.
- **Trabajo de Grado.** La página 6 incluye `3010664 Trabajo de grado` y `3010665 Cursos de posgrado`. Ambas filas comparten físicamente las celdas «8», «Sí» y el requisito de haber aprobado 34 créditos disciplinares (60 %). La agrupación exige 8 créditos en total. El snapshot de 2024 implementa el primer código y ya documenta el segundo. Crear dos obligaciones independientes exigiría 16 créditos. En la versión 2026, cualquiera de las dos modalidades satisface la agrupación mediante una expresión `ANY`. La segunda marca se conserva en el historial y aporta cero créditos adicionales, incluidos los excedentes.

## Transición del seguimiento personal

El registro web usa el acuerdo de 2026 para historiales nuevos y traslada automáticamente los historiales compatibles de 2024 al cargar. Si hay coincidencias de Libre Elección, estados incompatibles o discrepancias de Doble Titulación, las tres vistas siguen usando el snapshot histórico hasta que el estudiante revisa y confirma la transición. El importador de formato v1 siempre interpreta sus identificadores con el catálogo de 2024.

La vista previa reconstruye las marcas por código académico y calcula el progreso con los mismos topes de agrupación y Libre Elección de Vista Plan. Una coincidencia exacta de código se muestra como traslado de la entrada manual al catálogo, conservando el estado. Si difieren los créditos o existen estados incompatibles se solicita una decisión. Para registros sin código, una coincidencia de nombre normalizado con una incorporación permite sugerir el traslado. Se requiere confirmación para tratar esos nombres como la misma materia.

El historial de origen permanece íntegro. Un único guardado local conserva Matemáticas, el programa activo, el origen del vínculo dual, los cumplimientos externos y los hechos compartidos. La copia a 2026 y la marca de transición se escriben juntas. Cancelar o cerrar la vista previa conserva 2024. Recargar tras aplicar selecciona el resultado guardado. Si otra pestaña cambió el registro, el guardado se detiene hasta recargar los datos vigentes. La preferencia de confirmación dual permanece en su clave independiente.

La transición es una operación del simulador. Las reglas de [Doble Titulación y Libre Elección](doble-titulacion-y-libre-eleccion.md) conservan sus límites normativos. El snapshot de Matemáticas y las correspondencias institucionales verificadas se mantienen.
