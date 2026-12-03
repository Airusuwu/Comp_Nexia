# Contexto de Nexia

## Panel de acciones y selector de tema — 2026-12-03

- El panel se organiza en Ejecución, Audio, Vista y Archivo. Los ocho controles muestran sus atajos y se pueden activar desde el teclado. Los atajos anteriores de ejecución, detención, guardado y dictado se conservan.
- El selector Tema de la cabecera ofrece Clásico y Blanco y negro. Usa la preferencia `highContrast` existente y conserva la selección al recargar.

## Ejemplo inicial, atajos y dictado — 2026-12-02

- La integración `72b6a39` se publicó en `origin/front`. `main` y `back` conservan sus commits remotos.
- El ejemplo precargado usa asignaciones `<-` válidas y muestra «Es mayor a 5» al ejecutarse.
- Desde el editor, Control + S guarda, Control + Mayús + Enter detiene y Control + Alt + D activa o detiene el dictado. Control + Enter ejecuta.
- El dictado usa reconocimiento de voz del navegador en español de México y escribe directamente en el editor. Interpreta comandos como «abrir comillas» y «cerrar comillas». Escape detiene el micrófono.
- El vocabulario de dictado cubre las 28 palabras reservadas, tipos, booleanos y operadores lógicos del lexer, así como todos los operadores simbólicos y delimitadores. También incluye comentarios, saltos de línea, comillas simples y dobles, punto decimal y guion bajo. La guía de programación enumera las frases.
- Queda pendiente la comprobación con un micrófono real.

## Integración de correcciones del frontend con main — 2026-11-02

- Se actualizó `front` por avance rápido de `f0f6fec` a `e4ff77d`, conservando
  los cinco commits pendientes de su historial remoto. Las correcciones de
  `bbb717a` y `e4ff77d` incluyen resaltado de errores, desplazamiento de
  numeración, alineación con zoom y logo en alto contraste.
- Se integra `origin/main` (`386be36`, PR #8) en `front` mediante merge normal.
  La base incluye los ciclos, la generación y ejecución de cuádruplos y la
  optimización; no se reimplementa ni modifica su lógica de backend.
- El único conflicto de contenido fue `frontend/index.html`: se conservan
  juntos `error-highlight` y `block-cursor`. Los estilos y la lógica del
  frontend se conservan como en `e4ff77d`, salvo espacios fusionados por Git.
- El entorno DOM simulado de las pruebas se adapta a la nueva capa y a
  `querySelectorAll`. Se añaden regresiones de estructura HTML, resaltado,
  desplazamiento, zoom, limpieza al editar y límites de 100–200 %.
- Pasan 160 pruebas de backend, 11 de frontend y el chequeo de sintaxis.
  El control visual de Edge no pudo completarse: la herramienta agotó el
  tiempo de autorización. Los ensayos DOM no certifican la apariencia real.
- Esta integración se guarda localmente en `front`; push y PR hacia `main`
  quedan pendientes de autorización. `main` permanece en `386be36`.
- Las menciones anteriores de commits o publicación pendientes en `back` son
  históricas: el PR #8 ya está fusionado y el motor vigente ejecuta cuádruplos.

## Regla para el README público — 2026-09-26

- En el README de la raíz, no mencionar documentos de contexto, pasos internos,
  tareas para asistentes ni trabajo con IA. Presentar únicamente el proyecto,
  sus funciones y cómo iniciarlo.
- Los README de frontend y backend conservan su función de aportar contexto
  técnico; no modificarlos para aplicar esta regla al README de la raíz.

## Registro de errores — 2026-10-09

- Documentar los errores encontrados y sus correcciones en un único registro:
  `docs/errores/Errores.md`.
- Añadir cada hallazgo a ese archivo, indicando la fecha y la información
  pertinente (problema, causa, corrección y verificación cuando aplique). No
  crear un archivo separado por cada error.
- Este documento es solo un registro de errores; no convertirlo en un README ni
  en una guía de uso. Mantener el nombre `Errores.md`.
- Al continuar el trabajo en otro chat, consultar y ampliar el registro existente
  en vez de iniciar otra colección de archivos.

## Ejecución de cuádruplos y optimización — 2026-10-11

- El PR #7 de `back` hacia `main` se fusionó mediante squash en `6c2572a`.
  Antes de esta etapa, ambas ramas tenían el mismo contenido; su historial
  diverge por el squash. No se reescribieron commits ni se borraron ramas.
- Se trabaja en `back`, conservando como referencia la entrega publicada en
  `40ebe8a`. La implementación, sus pruebas y documentación se guardan en
  un commit local de `back`; la publicación en el remoto queda pendiente.
- La API genera el perfil ejecutable de cuádruplos versión 2 (`EVAL`, `TICK`
  y `executionMap`), optimiza constantes por defecto y ejecuta ese IR mediante
  `executeIntermediate`; no utiliza el AST para ejecutar. El perfil compacto
  versión 1 sigue disponible por compatibilidad en el generador independiente.
- `optimize: false` permite ejecutar cuádruplos sin optimizar. Se exponen IR
  original y optimizado, estadísticas, `analysis.optimization` y
  `executionEngine: "quadruples"` cuando inicia el motor. Health anuncia
  `intermediateExecution` y `optimization` además de las capacidades anteriores.
- La optimización calcula constantes seguras, propaga temporales dentro de
  bloques lineales y elimina copias constantes sin lectores. Conserva errores,
  evaluación estricta de Y/O, entradas/salidas, saltos y presupuesto de pasos.
- Se mantiene el intérprete anterior en `runtime/execute.js` como referencia,
  sin utilizarlo como fallback de la API. No se modifica el frontend.
- La validación funcional pasa 160 pruebas de backend: las 36 previas y 124
  nuevas (75 de motor, 26 de optimizador/contrato y 23 de API). Se comparan
  resultados, diagnósticos, entrada y pasos entre AST, IR original e IR
  optimizado; también se prueban 80 programas con semilla fija, límites,
  cancelación, replay, aislamiento y fallos internos sin fallback.
- Pasan ocho pruebas existentes de preferencias/apertura en frontend, el
  chequeo de sintaxis y `git diff --check`. No se modifica código del frontend
  ni se realiza revisión visual del navegador en esta etapa.
- El plan reproducible está en `backend/tests/README.md` y los resultados en
  `docs/pruebas/intermediate-runtime.md`. No se encontraron nuevos defectos
  de producción con estos escenarios. El servidor de desarrollo no se reinició;
  las pruebas HTTP usan y cierran puertos efímeros.
- La limitación de evaluación/diagnósticos del perfil compacto está registrada
  en `docs/errores/Errores.md`. El contrato actualizado se explica en
  `docs/tecnica/intermediate-code.md` y `docs/tecnica/runtime.md`.

## Estado de ramas — 2026-10-10 (histórico)

- Se integraron localmente en `back` los cambios publicados de `main`,
  conservando el trabajo propio de ambas ramas. La sincronización está
  pendiente de publicarse en `origin/back`.
- La rama `back` queda como base para continuar el desarrollo del compilador.

## Generación de código intermedio — 2026-10-10 (histórico)

- Implementada localmente en `back` como cuarta fase, después de semántica.
  `generateIntermediate(ast)` genera cuádruplos deterministas con tipos,
  ámbitos, IDs internos y ubicaciones; cubre todo el lenguaje vigente.
- `/api/analyze` y `/api/execute` añaden `intermediateCode` y
  `analysis.intermediate`; `/api/health` añade la capacidad `intermediate`.
  Con errores previos, la generación queda omitida y el campo es `null`.
- El motor mantiene la ejecución del AST. La consulta del código intermedio
  es por API, sin cambios de frontend ni optimización.
- Pasan 36 pruebas persistentes: las 11 de ciclos y 25 nuevas de generador/API.
  También pasan el chequeo de sintaxis y `git diff --check`.
  El contrato se documenta en `docs/tecnica/intermediate-code.md` y la guía
  del backend incluye el nuevo recorrido. La implementación se guarda en
  `back`; su publicación en el remoto queda pendiente.
- Servidor local reiniciado en `http://127.0.0.1:3000/`: health confirma
  `intermediate: true`; se verificó generación completa y salida `14` para
  `2 + 3 * 4`. El PID observado al reiniciar es `25856`.

## Compilador: alcance aprobado (2026-10-10)

- `Para` y `Repetir` quedaron implementados localmente en el compilador de `back`.
  `npm.cmd --prefix backend test` pasa 11 pruebas de ejecución por la API; también
  pasan `npm.cmd --prefix backend run check` y `git diff --check`.
- `Para` usa contador local ENTERO, límite inclusivo, incremento fijo de uno y cero
  iteraciones cuando inicio supera el límite. La forma vigente es
  `Para i <- inicio Hasta Hacer límite`; no tiene cláusula de paso.
- `Repetir ... Hasta Que` evalúa una condición BOOLEANO al final; el cuerpo corre
  al menos una vez. La condición solo accede a variables declaradas fuera del
  cuerpo.
- El front no forma parte de este cambio. Funciones y paso configurable siguen
  fuera del alcance.

## Sprint 1 — alto contraste y preferencias — 2026-10-09

- Se implementan en `front` los puntos 8 y 9 de Ideas mejoras (Sprint 1), con
  preferencias locales del navegador.
- El control de contraste está al final de la barra lateral y alterna el tema
  monocromático negro y blanco.
- `localStorage` recuerda el tema, el tamaño de texto (100–200 %, en pasos de
  25 %) y si la terminal está minimizada. Una terminal minimizada sigue oculta
  tras recargar; ejecutar la vuelve a mostrar y guarda ese estado.
- El almacenamiento se limita al mismo navegador/perfil. Sincronizar preferencias
  entre cuentas o dispositivos requeriría persistencia del lado del servidor.
- La lógica de preferencias está integrada en el `editor.js` que ya sirve el
  backend; no se importa un archivo JavaScript adicional ni se requiere cambiar
  la lista estática de `back`.
- Se añadieron cinco pruebas con `node:test` en `frontend/tests/` para valores
  predeterminados, preferencias inválidas, almacenamiento no disponible y 12
  restauraciones consecutivas de los estados visible y minimizado; pasan en Node
  24.11.1. `npm.cmd --prefix backend run check` también pasó sin cambios en
  archivos del backend. La comprobación visual en navegador queda pendiente; los
  cambios aún no tienen commit.

## Estado de referencia previo - 2026-09-25 (historico)

**Leer esta sección primero.** El resto del archivo conserva la historia de cada
etapa; menciones antiguas de trabajo pendiente, ramas o servidores no sustituyen
el estado indicado aquí. Antes de actuar en otro chat, comprobar `git status`,
la rama actual y las referencias remotas porque pueden haber cambiado.

### Proyecto y repositorio

- Nexia es un entorno educativo de pseudocódigo orientado a personas con baja
  visión o ceguera. La primera versión permite escribir, analizar y ejecutar
  programas básicos en un navegador de PC.
- Repositorio: `https://github.com/Airusuwu/Comp_Nexia.git`.
- Rama actual al preparar este resumen: `main`, sincronizada con `origin/main`
  en `90e05a0`. El árbol estaba limpio antes de editar este contexto.
- `back` está publicada en `origin/back` hasta `63110da`; `front` está publicada
  en `origin/front` hasta `c40667d`. No eliminar ramas ni reescribir historial.
- Integraciones realizadas: PR #2, primera versión (`4d25887`); PR #3,
  documentación de Sprint 0, comentarios y Guardar/Zoom (`d29bfc9`); PR #4,
  corrección de la altura del editor desde `front` (`90e05a0`). Los tres se
  fusionaron mediante **Squash and merge**. En `main` están los cambios de ambos
  frentes; no queda un PR de esta secuencia pendiente de integración.

### Funcionalidad disponible

- Frontend en `frontend/`: editor multilínea con numeración, diagnósticos
  accesibles, terminal de resultados y los botones existentes de acciones.
- Ejecutar o `Ctrl+Enter` analiza y ejecuta mediante el backend local. Detener
  cancela una ejecución en curso. `Leer` solicita datos dentro de la terminal,
  con Enter/Enviar y Escape/Detener. El código se conserva ante errores.
- **Abrir archivo** carga un `.txt` UTF-8 de hasta 64 KiB y confirma antes de
  reemplazar el código. Guardar descarga `programa-nexia.txt`. Reducir texto y
  Aumentar texto ajustan código y resultados en pasos de 25 %, entre 100 % y 200 %.
  Al cambiar el zoom, un aviso central muestra el porcentaje y el límite durante
  3 segundos.
- **Escuchar resultado** usa la voz disponible en el navegador para leer los
  resultados y diagnósticos de la última ejecución. El mismo botón detiene la
  lectura; requiere compatibilidad con Web Speech API y no necesita cambios en `back`.
- La corrección del PR #4 mantiene fija la altura del editor cuando crecen las
  salidas; la terminal aparece inmediatamente debajo del editor.
- Backend Node.js 24 sin dependencias externas: lexer, parser con AST, análisis
  semántico, tabla de símbolos, reglas de tipos e intérprete básico. Rutas:
  `GET /api/health`, `POST /api/analyze` y `POST /api/execute`.
- Lenguaje actual: `Inicio`/`Fin`, `Definir`, asignación `<-`, cinco tipos,
  expresiones aritméticas y booleanas, `Si`/`Sino`, `Mientras`, `Leer` y
  `Escribir`. Declaraciones múltiples usan comas; las palabras reservadas no
  distinguen mayúsculas. `Escribir "Resultado: ", c` muestra texto y valor.
- El motor distingue `analyzed`, `completed`, `waiting_input`, errores y
  cancelación. La ejecución tiene límites y precisión REAL aproximada.

### Verificación y entorno

- La secuencia de integración pasó `npm.cmd --prefix backend run check` y
  `git diff --check`. La verificación de 64 enlaces locales de documentación
  terminó sin enlaces rotos antes de abrir los PR.
- La corrección visual se reprodujo en Edge PC con 15 salidas: después del
  ajuste el editor permaneció en 480 px y la terminal en la misma posición.
  No se repitió esa prueba visual después de fusionar el PR #4; el código
  integrado corresponde al commit que se verificó.
- Al redactar este resumen hay un servidor local activo en
  `http://127.0.0.1:3000/`; `GET /api/health` respondió `status: ok` con análisis
  y ejecución disponibles. Ese proceso puede dejar de existir en otro chat.
  Para iniciarlo desde la raíz: `npm.cmd --prefix backend start`. No requiere
  `npm install`, `.env`, Python ni base de datos.
- Las comprobaciones funcionales históricas están en
  `docs/pruebas/verification.md` y `docs/tecnica/runtime.md`; no existe una
  suite persistente. Aún falta auditoría real con lector de pantalla. Se
  priorizó PC y no se hicieron pruebas móviles en esta etapa.

### Documentación y Sprint 1

- Índice documental: `docs/README.md`. Primer entregable:
  `docs/sprints/Sprint 0.md`. Guía de lenguaje:
  `docs/guias/guia-programacion.md`. Guía del código:
  `backend/GUIA_CODIGO.md`.
- El documento Sprint 0 es un registro histórico redactado antes de los PR #3
  y #4; su tabla de «ajustes posteriores» menciona pendientes que **ya están
  integrados**. Esta sección del contexto contiene el estado actualizado.
- El PDF A5 está en `docs/referencias/A5 Reglas de tipos de datos.pdf`, ignorado
  por Git. Las reglas aplicadas están documentadas en `docs/tecnica/`.
- Para Sprint 1 aún no hay alcance aprobado. Acordar primero qué funciones
  nuevas implementar y sus criterios de aceptación. `Para`, `Repetir`, funciones,
  inserción desde los botones de estructuras siguen sin implementarse. No
  presentar ejemplos conceptuales de Para/Repetir como sintaxis
  ejecutable. Revisar gramática y reglas antes de ampliar el lenguaje.
- Flujo de trabajo acordado: conservar cambios locales, desarrollar en la rama
  correspondiente, verificar en PC, registrar el avance y crear PR hacia
  `main`; integrar mediante Squash and merge tras revisión. Al terminar cada
  etapa, actualizar este contexto sin borrar las decisiones anteriores.

## Próximos pasos vigentes — 2026-09-26

1. Antes de abrir otro chat, conservar esta actualización de contexto. Al
   redactar esta sección, `docs/contexto/CONTEXTO.md` es el único archivo
   modificado localmente y todavía no tiene commit ni push. Si se publica,
   comprobar el flujo de ramas y PR acordado; no asumir que ya está en GitHub.
2. Revisar con el equipo el resultado de Sprint 0 en `main` y definir el objetivo,
   las funciones y los criterios de aceptación de Sprint 1. No hay alcance de
   Sprint 1 aprobado todavía.
3. Registrar el plan de Sprint 1 en `docs/sprints/` antes de implementar. Si se
   seleccionan `Para` o `Repetir`, acordar su sintaxis y sus reglas; después
   ampliar lexer, parser, semántica, intérprete, ejemplos y mensajes de error.
4. Para cada función aprobada, trabajar en la rama correspondiente, preservar
   cambios ajenos y verificar el recorrido completo en PC. Añadir pruebas
   repetibles donde corresponda; la auditoría con lector de pantalla real sigue
   pendiente.
5. Actualizar este contexto y la documentación del sprint con los resultados
   reales. Proponer los cambios terminados mediante PR hacia `main` y fusionar
   con Squash and merge tras revisión.

Los «siguientes pasos» de las secciones anteriores son registros de decisiones
tomadas durante Sprint 0. No son tareas activas si contradicen esta lista o el
estado vigente del repositorio.

## Organización documental — 2026-09-25

- La documentación se agrupa por proyecto, contexto, guías, técnica, pruebas,
  sprints y referencias. El índice de entrada está en docs/README.md.
- Para continuar en otro chat, leer primero este archivo; las secciones antiguas
  se conservan como historia y deben contrastarse con el estado actual de Git.
- El PDF A5 se mueve a docs/referencias/ y permanece ignorado por Git.
- Se actualizaron enlaces y rutas sin modificar el funcionamiento del sistema.

## Documentación del backend para el equipo — 2026-09-11

- Se añade backend/GUIA_CODIGO.md con mapa de archivos, recorrido HTTP/análisis/
  ejecución, tabla de símbolos, reglas, estados, Leer y límites.
- Se añaden comentarios en los 14 módulos JavaScript del backend a petición del
  usuario, sin modificar la lógica ni el frontend.
- La guía de programación y la corrección visual pendientes se conservan aparte.
- Validación: npm.cmd --prefix backend run check y git diff --check satisfactorios;
  los cambios en src/ son únicamente líneas de comentarios añadidas.

## Corrección del espacio vacío al ejecutar — 2026-09-11

- Reproducido en Edge PC con un programa de 8 líneas y 15 salidas: la numeración
  permanecía en 8, pero el editor crecía de 486 a 1554 px aproximadamente.
- Causa: las filas 2fr/1fr del contenedor sin altura fija vinculaban la altura
  del editor al tamaño de los resultados.
- Se independiza la fila del editor (30rem) y se deja crecer la terminal según
  su contenido, con alineación superior. No se modifica el código del usuario.
- Verificado en Edge PC después del cambio: editor de 480 px y comienzo de la
  terminal en 575.2 px antes y después de ejecutar las 15 salidas; las 8 líneas
  permanecen intactas. Revisión visual y git diff --check satisfactorios.

## Restauración de Guardar y Aumentar texto — 2026-09-11

- Por solicitud del usuario se habilitan los dos botones existentes, sin añadir
  controles ni cambiar la paleta o el diseño inicial.
- Guardar descarga el contenido actual del editor como programa-nexia.txt UTF-8,
  conservando saltos de línea y espacios; puede reabrirse con Ctrl+O (hasta 64 KiB).
- Aumentar texto recorre 100, 125, 150, 175 y 200 %, y vuelve a 100 %.
  Afecta código, numeración, resultados y entrada de consola, no toda la interfaz.
- Estas decisiones sustituyen los pendientes históricos de ambos botones.
- No se alteran el código, los diagnósticos ni una ejecución activa al usarlos.

## Preparación del PR de la primera versión

- Uriel autorizó subir back y crear el PR hacia main, sin fusionarlo.
- README raíz ampliado con requisitos Node 24.11.1–24.x, ausencia de dependencias
  externas, descarga, arranque, prueba de suma con Leer, comprobación y apagado.
- Se documentaron problemas habituales y que el arranque normal usa puerto 3000.
- Mensaje antiguo de server.js corregido para reflejar la ejecución disponible.
- El push anterior quedó confirmado hasta 603699f; esta documentación se añade
  en otro commit antes de crear el PR. No se usa force ni merge automático.

## Estado vigente — Leer integrado en terminal

- Uriel pidió sustituir los mensajes emergentes por entrada tipo consola.
- Leer muestra un formulario dentro de la terminal: etiqueta variable/tipo,
  campo enfocado y Enviar; Enter confirma, Escape o Detener cancela.
- El historial intercala salidas y entradas (> valor), sin duplicados durante
  el replay. Se conserva la paleta y no se cambian reglas ni backend.
- La espera no bloquea la página ni activa el timeout HTTP. Editar/cancelar
  oculta la entrada y libera la promesa y listeners; el código se conserva.
- Formulario fuera del aria-live, con etiqueta, ayuda y foco visible. Falta
  auditoría con lector real; no se hicieron comprobaciones móviles.
- Edge PC: dos lecturas 3/4 con suma 7, Enter/Enviar, Escape y dato inválido
  comprobados; check de sintaxis satisfactorio. Documentación actualizada.
- Rama back, commit local sin push. El servidor sigue en 127.0.0.1:55962;
  copiar el código antes de recargar las pestañas abiertas para obtener el JS nuevo.

## Estado vigente — ejecución básica implementada (2026-09-10)

- Uriel solicitó ejecutar las operaciones ya implementadas. Se añadió un
  intérprete de AST sin eval, con valores tipados y ámbitos independientes.
- Ejecutar/Ctrl+Enter ahora usa /api/execute; /api/analyze conserva solo análisis.
  Incluye aritmética, lógica, comparación, texto, Si/Sino, Mientras y E/S reales.
- Leer usa diálogo nativo y replay determinista con inputs, sin sesiones. Cancelar
  termina la secuencia. Detener aborta la petición; el motor atiende cancelación.
- No hay botones nuevos ni rediseño. Salidas parciales se conservan ante error;
  el éxito se distingue de espera de datos y error runtime.
- Límites técnicos, precisión REAL aproximada, ENTERO seguro y formato de
  entrada están explícitos en docs/tecnica/runtime.md; no se atribuyen al PDF.
- 93 aserciones aprobadas, check satisfactorio. Edge PC: suma/resta/producto/
  división, Leer 4.5 con resultado 9 y cancelación del diálogo verificados.
- Sin suite persistente, auditoría con lector de pantalla ni pruebas móviles.
  Guardar/Aumentar texto e inserción de estructuras siguen pendientes.
- Muestra antigua del editor permanece inválida (← y Escribir y); usar ejemplo
  de docs/tecnica/runtime.md. El código del usuario no se corrige automáticamente.
- Servidor actualizado en http://127.0.0.1:55962/. Rama back; commit local sin
  push ni integración a main. Los estados anteriores se conservan como historia.

## Estado vigente — punto 10 verificado con pendientes (2026-09-10)

- 26 programas y 140 aserciones de integración HTTP satisfactorias; se probaron
  reglas A5, declaraciones múltiples, fases, errores, límites y rutas privadas.
  Check de sintaxis satisfactorio. Script temporal eliminado, sin nueva suite.
- Edge PC: pegado, Ctrl+Enter, errores de las tres fases, editor vacío, Tab y
  Shift+Tab, Ejecutar con Enter, foco visible, numeración desplazada hasta línea
  63 y marca de error en línea 62. Sin pruebas móviles ni cambios de interfaz.
- Se verificó desconexión real sin pérdida de código y recuperación al reiniciar
  el servidor. Queda activo en http://127.0.0.1:55962/ para revisión del usuario.
- docs/pruebas/verification.md registra evidencia, casos repetibles y límites. No se
  presenta el árbol accesible como una prueba real con lector de pantalla.
- Pendientes de validación: NVDA/Narrador, selector .txt real y pruebas de
  latencia/timeout. No se afirma que todo el criterio del punto 10 esté cumplido.
- Pendientes funcionales: motor, entrada/salida y detención; Guardar/Aumentar
  texto y estructuras retirados en el punto 4. Escuchar/dictado fuera del alcance.
- Esta etapa solo actualiza documentación. Rama back, commit local sin push.
  Siguiente implementación principal: acordar e implementar el motor; no iniciar
  automáticamente ni tratar análisis exitoso como programa ya ejecutado.

## Ampliación vigente — declaraciones múltiples (2026-09-10)

- Uriel solicitó permitir `Definir a, b, c Como ENTERO`.
- Parser: Declaration usa targets (lista de identificadores con ubicación)
  en lugar de target, tanto para una variable como para varias.
- Semántica: registra cada nombre con el tipo común y sin inicializar;
  mantiene ámbitos, equivalencia de mayúsculas y rechazo de duplicados.
- Leer y asignaciones no cambian. No se modificó el frontend.
- Validación: declaraciones simples/múltiples, cinco tipos, comas incorrectas,
  duplicados, inicialización, ubicaciones y API; comprobación de sintaxis.
  No se añade ejecución ni se da por terminado el punto 10.

## Estado vigente — punto 9 implementado (2026-09-09)

- Uriel aprobó ámbitos locales para Si/Sino/Mientras e identificadores sin
  distinción de mayúsculas. Se conservan nombres originales y tipos fijos.
- Tabla de símbolos y recorrido semántico del AST implementados. Se reutiliza
  el módulo de tipos para operaciones, asignaciones y condiciones.
- Inicialización por caminos: intersección de ramas; los ciclos no garantizan
  inicialización posterior. Los ámbitos hijos no filtran declaraciones.
- Cero conocido se diagnostica; valores desconocidos y Leer registran controles
  runtime. Propagación exacta limitada y conservadora, detallada en
  docs/tecnica/semantic-analysis.md; no se impone precisión numérica al futuro motor.
- API: analyzed/200 o semantic_error/422; semántica skipped si falla una fase
  previa. Incluye symbols y runtimeChecks; executed false, results vacío.
- Solo cambian contrato y mensajes del frontend, sin nuevos elementos visuales.
- 498 aserciones satisfactorias de semántica/símbolos/API. Sin dependencias,
  suite persistente, pruebas móviles ni auditoría nueva de navegador.
- Trabajo en back, cierre con commit local sin push. Al iniciar no había
  cambios pendientes en Git; no se modificó GUIA_GIT.md.
- Siguiente: punto 10, verificación integral. Ejecución real aún pendiente;
  no confundir validación semántica con ejecución, ni declarar terminados los
  controles del punto 4 que fueron retirados.

## Estado vigente — punto 8 implementado (2026-09-09)

- Uriel aprobó Inicio/Fin, una instrucción por línea, Mientras/Hacer/FinMientras
  y precedencia: paréntesis, unarios, multiplicativos, aditivos, comparaciones,
  Y, O. Se distingue esta aprobación de las reglas originalmente documentadas.
- Parser independiente en backend/src/parser/parse.js: declaraciones,
  asignaciones, Leer, Escribir, Si/Sino y Mientras; AST con ubicaciones UTF-16.
  Conserva literales sin conversiones; no evalúa ni comprueba tipos.
- Ante error sintáctico devuelve el primer diagnóstico ubicado y ast null.
  Límites técnicos de recursión y profundidad protegen el servicio.
- API: 200/partial con AST o 422/syntactic_error. Si falla el lexer, sintaxis
  skipped. Semántica not_implemented, executed false, results vacío.
  health declara syntactic true y mantiene analysis general false.
- Frontend: solo contrato y mensajes de los controles existentes; sin cambios
  visuales. La muestra antigua con ← se conserva y sigue requiriendo <-.
- 397 aserciones de parser/AST/API aprobadas y comprobación de sintaxis.
  Sin nuevas dependencias, pruebas móviles ni auditoría nueva de navegador.
- docs/tecnica/syntax-analysis.md documenta gramática, AST, decisiones técnicas,
  pruebas y pendientes. No hay suite persistente ni recuperación múltiple.
- Rama back; conservar GUIA_GIT.md ajeno al commit, sin push ni integración.
  Siguiente: punto 9, semántica y símbolos. Motor de ejecución aún pendiente.

## Estado vigente — punto 7 implementado (2026-09-09)

- Uriel confirmó que las palabras reservadas deben reconocerse igual en
  mayúsculas/minúsculas. Se conserva el lexema original de cada token.
- `backend/src/lexer/tokenize.js` reconoce palabras documentadas, identificadores,
  literales, operadores y delimitadores con posiciones UTF-16, líneas y columnas.
  No comprueba compatibilidad de tipos ni ejecuta operaciones.
- Detecta símbolos inválidos, literales sin cerrar y CARACTER incorrecto;
  recupera el análisis y limita errores. Los formatos pendientes del PDF se
  distinguen con UNSPECIFIED_LITERAL_FORMAT, sin inventar reglas aprobadas.
- POST /api/analyze devuelve 200/partial o 422/lexical_error con tokens,
  diagnósticos y fases. analysis general sigue false; lexical es true.
  Sintaxis, semántica y ejecución siguen pendientes, sin resultados ficticios.
- Se conectaron esos estados a la terminal existente cambiando solo mensajes
  y aceptación del contrato; sin botones, rediseño ni pruebas móviles.
- 102 aserciones de lexer/API y comprobación de sintaxis satisfactorias.
  `docs/tecnica/lexical-analysis.md` detalla alcance, posiciones, convenciones técnicas,
  recuperación, palabras todavía sin gramática y validaciones.
- La muestra previa conserva ←: el lexer indica reemplazarla por <- según A5.
  No se corrige automáticamente el código del usuario.
- Rama back, commit local sin push; cambio del usuario en GUIA_GIT.md intacto.
  Próximo paso: punto 8, gramática y AST, consultando lo no documentado antes
  de decidir cierres, precedencia completa y estructuras adicionales.

## Estado vigente — punto 6 implementado (2026-09-09)

- Se leyó el PDF A5 completo mediante extracción de texto y se contrastaron
  las 15 reglas numeradas con los ejemplos. No se modificó ni añadió el PDF
  a Git. Las tablas no se verificaron visualmente; véase `docs/tecnica/type-rules.md`.
- Implementados `backend/src/types/compatibility.js`, `guards.js` y
  `literals.js`: cinco tipos, matriz de operadores, asignación, entrada/salida
  tipadas, condiciones, agrupación y controles de estado y divisor.
- 449 aserciones satisfactorias, incluida la matriz binaria completa de 325
  combinaciones y rechazo de conversiones no permitidas. La comprobación de
  sintaxis incluye los nuevos módulos. No se añadieron dependencias.
- No hay todavía lexer, parser, tabla de símbolos ni motor. Los controles
  auxiliares reciben estado del llamador; su aplicación a programas requiere
  esas fases. La API conserva 501/unavailable y executed false.
- Literales básicos reconocidos; formatos no especificados tienen diagnóstico
  diferenciado. Pendientes: escapes, variantes decimales, precisión/rangos,
  grafemas de CARACTER, gramática, ámbitos y formato de entrada de Leer.
  El documento de reglas distingue decisiones técnicas y reglas del PDF.
- Trabajo en `back`; frontend intacto, sin pruebas móviles ni de navegador.
  Se conserva la modificación de Uriel en `GUIA_GIT.md`, fuera del commit.
- Cierre mediante commit local sin push. Siguiente punto: 7, análisis léxico;
  consultar las decisiones de literales necesarias antes de inventar sintaxis.

## Estado vigente — punto 5 implementado (2026-09-09)

Este registro prevalece sobre los anteriores. Por decisión de Uriel, las
validaciones siguientes se centran en PC; no repetir comprobaciones móviles
ni tareas accesorias que consuman tiempo sin aportar al funcionamiento actual.

- Rama `back`; cambios del usuario en `GUIA_GIT.md` conservados y excluidos
  del commit. El PDF permanece ignorado y sin leer hasta el punto 6.
- Se sustituyó la lista estática por un textarea con numeración y selección
  nativas, sin botones nuevos ni rediseño. El script necesario es
  `frontend/assets/js/editor.js`; la terminal existente muestra estados reales.
- El botón existente Ejecutar y Ctrl+Enter envían código; NO ejecutan aún.
  Detener, Escuchar, Aumentar texto y Guardar siguen pendientes del punto 4.
- Ctrl+O desde el editor abre .txt UTF-8 de hasta 64 KiB, confirmando reemplazo.
  Apertura implementada, pero no verificada de extremo a extremo: la extensión
  bloqueó la selección automática de archivos por permisos; no se cambiaron.
- Node sirve frontend y API en `http://127.0.0.1:3000/`. Iniciar desde la raíz
  con `npm.cmd --prefix backend start`. No requiere paquetes externos.
- `POST /api/analyze` valida JSON, tamaño y texto vacío, con diagnóstico
  estructurado. Una solicitud válida responde 501/unavailable: recibido pero
  sin analizadores. `executed` permanece false y `results` vacío.
- El contrato completo, códigos HTTP y convención de ubicaciones se registran
  en `backend/README.md`. No se inventaron reglas ni diagnósticos del lenguaje.
- La interfaz conserva código ante fallos, indica procesamiento y vacío,
  descarta respuestas obsoletas al editar y limita la espera a 8 segundos.
  Mensajes accesibles y errores textuales con inversión de colores; las
  futuras líneas diagnosticadas se señalarán en el canal de numeración.
- Verificado: sintaxis de todos los módulos; 23 comprobaciones HTTP con
  aserciones; en Edge de PC, edición, envío Ctrl+Enter, texto conservado con
  acentos/espacios/líneas vacías y aviso de editor vacío. Se conservan estas
  verificaciones de la sesión anterior, sin repetirlas innecesariamente.
- Limitaciones: no se completó prueba con lector de pantalla, selección real
  de archivo ni comprobación final de desplazamiento sincronizado. El navegador
  no está disponible al retomar. No se presenta esto como auditoría completa.
- Documentación actualizada y cierre en commit local sin push. Próximo paso:
  punto 6, leer el PDF A5 y convertir sus reglas en compatibilidad de tipos.

## Estado vigente — retirada de cambios del frontend (2026-09-09)

Este registro sustituye el estado funcional descrito para el punto 4 abajo,
que se conserva únicamente como antecedente histórico.

- Uriel pidió retirar las adiciones al frontend y centrarse en dar
  funcionamiento al proyecto conforme al plan, sin añadir elementos al diseño.
- Se restauró el contenido de `frontend/` al estado anterior al punto 4
  (`b49ca15`): se retiraron Restablecer texto, ayuda desplegable, mensajes,
  cambios de estilos y el archivo `assets/js/actions.js`.
- Por tanto, Guardar y Aumentar texto vuelven a ser controles estáticos.
  El punto 4 queda pendiente; no se deben anunciar esas acciones como terminadas.
- La infraestructura del backend permanece intacta. No se leyó el PDF.
- Se detectaron cambios locales del usuario en `GUIA_GIT.md`; no se tocaron
  ni deben incluirse en el commit de esta retirada.
- Para continuar: conservar la interfaz existente y limitar los futuros
  cambios a la conexión funcional necesaria según el plan, sin controles
  adicionales ni rediseño. No se avanzó al punto 5 en esta retirada.

## Estado vigente — punto 4, acciones locales implementadas (2026-09-09)

Este registro prevalece sobre los anteriores. El punto 4 tiene integración
pendiente: Ejecutar y Detener requieren el motor; no están terminados.

- Rama `back`, inicio limpio después de `b49ca15`. Se conservaron backend,
  diseño y reglas pendientes. No se leyó el PDF ni se añadieron dependencias.
- Uriel confirmó: Guardar debe producir un archivo que pueda volver a abrir,
  y Aumentar texto debe afectar solamente código y resultados.
- Se implementó descarga local `programa-nexia.txt` en UTF-8 desde el contenido
  visible, sin números de línea, conservando saltos y dos espacios para la
  indentación visual del ejemplo. No se envía información al backend.
  El mensaje dice descarga solicitada, no afirma que el usuario la haya guardado.
- El editor aún es estático: lo descargado es el ejemplo. Leer de vuelta el
  archivo en Nexia queda pendiente del editor del punto 5; al habilitarlo,
  Guardar deberá tomar su valor real en lugar de la lista de demostración.
- Aumento local de código y resultados en pasos de 25 %, desde 100 % hasta
  200 %, con Restablecer texto. Estos límites son una decisión de interfaz,
  no una regla del lenguaje. No cambia títulos ni botones ni limita el zoom
  del navegador. La preferencia no se persiste y vuelve al recargar.
- `frontend/assets/js/actions.js` implementa ambas acciones; HTML mantiene
  controles deshabilitados hasta que JavaScript habilita lo disponible.
  Los manejadores respetan los límites aunque el control conserve foco.
- Ejecutar/Detener siguen deshabilitados con explicación textual; Escuchar
  continúa fuera de alcance. Se añadió ayuda desplegable nativa, referencias
  accesibles, estado `aria-live` y foco visible, sin lectura de voz integrada.
- Validaciones: sintaxis JavaScript con `node --check`; revisión en Edge de
  navegación Tab, activación Enter/Espacio, límite 200 %, restablecimiento,
  ayuda desplegable, nombres y estados en el árbol de accesibilidad.
  Se revisó visualmente escritorio y móvil de 390 × 844, incluidos los
  resultados al 200 %. No se realizó prueba con lector de pantalla real
  ni auditoría WCAG completa; no se certifica accesibilidad por el árbol solo.
- Se disparó una descarga real y se leyó el archivo generado en Descargas:
  texto UTF-8, acentos, flecha, saltos e indentación conservados. Se dejó ese
  archivo de comprobación en el equipo; no se añadió al repositorio.
- Solo se utilizó un servidor temporal para el frontend, sin servir docs ni
  el PDF. No se inició el motor ni se conectó el frontend a la API.
- Cierre mediante commit local sin push. Siguiente paso: punto 5, editor real,
  apertura de archivos guardados y comunicación estructurada con backend.
  Mantener explícito que los analizadores y la ejecución siguen pendientes.

## Estado vigente — punto 3 completado (2026-09-09)

Este registro tiene prioridad sobre los anteriores. El punto 4 no se ha iniciado.

- Rama activa: `back`. Se inició sin cambios locales, después del cierre del
  punto 2 (`7893bf1`). Se conservaron frontend, documentación histórica y PDF.
- Tecnología elegida y justificada antes de crear infraestructura: JavaScript
  con módulos ES y Node.js 24.x. El equipo tiene Node.js 24.11.1 y npm 11.6.2.
  No había decisiones tecnológicas previas para backend. Se utiliza `node:http`
  integrado; no se instalaron dependencias, frameworks ni base de datos.
- `backend/package.json` define arranque y comprobación de sintaxis.
  `backend/src/server.js` arranca en `127.0.0.1:3000`; `src/api/app.js` separa
  la capa HTTP. Solo existe `GET /api/health`, con capacidades de análisis y
  ejecución explícitamente desactivadas. No sirve archivos ni conecta el editor.
- Se reservaron lexer, parser, semantic, types, symbols, diagnostics, runtime
  y tests. Los directorios del lenguaje solo contienen `.gitkeep`; no hay
  analizadores, reglas inventadas ni resultados simulados. `tests/README.md`
  registra cobertura pendiente, no una suite aprobada.
- `backend/README.md` documenta tecnología, arranque, responsabilidades y límites.
  Los componentes del lenguaje serán independientes de HTTP y del DOM; la
  ejecución real deberá interpretar el AST, no utilizar eval/Function.
- Validaciones realizadas: `npm.cmd --prefix backend run check` sin errores;
  comprobación HTTP local con puerto efímero y aserciones de salud 200, JSON,
  capacidades desactivadas, ruta inexistente 404 y método no permitido 405.
  El servidor temporal se cerró al finalizar. Esto no prueba el compilador.
- Se confirmó frontend sin modificaciones y PDF excluido. No se leyó el PDF,
  ni se probaron navegador o lector de pantalla. No hay ejecución de pseudocódigo.
- Cierre mediante commit local sin push. No se actualizó software del equipo.
- Siguiente paso: punto 4, acciones de la barra izquierda. Precisar Guardar y
  Aumentar texto; respetar exclusión de voz. Ejecutar/Detener seguirán pendientes
  de conexión y motor real, sin anunciar funcionamiento inexistente.

## Estado vigente — punto 2 completado (2026-09-09)

Esta sección tiene prioridad sobre los registros históricos posteriores.
El punto 2 abarca revisión y documentación; el punto 3 no se ha iniciado.

### Objetivo y alcance acordados

- Nexia es un compilador educativo orientado a personas con baja visión o
  ceguera. Se conservarán la paleta amarilla/violeta y el diseño existente.
- El objetivo funcional incluye escribir, editar, seleccionar y pegar código,
  analizarlo y ejecutarlo realmente. Uriel aclaró que `Ejecutar` debe realizar
  operaciones, solicitar datos con `Leer` y mostrar salidas de `Escribir`.
- `Detener` debe interrumpir el programa; deben existir límites para evitar
  ciclos infinitos. Un análisis exitoso no equivale a una ejecución realizada.
- No se incorporará dictado ni lectura de voz integrada en esta etapa. Esto
  no excluye la compatibilidad con lectores de pantalla externos.
- Se avanzará por puntos, verificando cada cierre y actualizando este archivo;
  no se tomarán funcionalidades pendientes como si ya estuvieran terminadas.

### Revisión y estado real del código

- Se revisaron README, el plan histórico, la guía de diseño, este contexto,
  las secciones de colaboración de la guía Git y el HTML; se inspeccionaron
  los estilos de paleta, foco, editor y adaptación de pantalla.
- `frontend/index.html` no carga scripts. El editor es una lista estática;
  los cinco botones de acciones y los seis de estructuras están marcados
  con `aria-disabled="true"`. No existe edición, envío ni ejecución real.
- La terminal contiene resultados y errores fijos de demostración. No deben
  reutilizarse como pruebas de resultados correctos del futuro motor.
- `backend/` contiene únicamente `.gitkeep`; no hay tecnología configurada,
  API, analizadores, motor, almacenamiento ni pruebas automatizadas.
- No se encontró una gramática completa en los documentos de texto revisados.
  La muestra visual usa `←`, mientras que el plan nuevo exige `<-`: no se
  asumirá que ambas formas son válidas sin una regla explícita.

### Decisiones vigentes y cambios respecto de la maqueta

- La rama activa es `back`, no `front`. El punto 1 quedó registrado en
  `24affcc`; `main` contiene el frontend integrado en `aade6e8`.
- Las restricciones históricas de no añadir JavaScript ni backend eran de
  la entrega visual. La nueva etapa sí contempla funcionalidad, pero todavía
  no se ha implementado ni seleccionado una tecnología.
- La indicación antigua de editar solo backend desde `back` se sustituye
  para esta etapa: los cambios de interfaz se harán en `frontend/`, aun
  trabajando en `back`. No se mezclará código de interfaz en `backend/`.
- La voz prevista en los pendientes antiguos queda fuera de esta etapa;
  `Escuchar resultado` no se habilitará como si ya tuviera funcionamiento.
- La aclaración de Uriel amplía el plan original de análisis con un motor de
  ejecución real. Su integración y pruebas deben planificarse explícitamente
  después del análisis semántico, antes de declarar cumplido ese objetivo.
- La tecnología se seleccionará y justificará en el punto 3 antes de añadir
  dependencias. Se separarán comunicación, léxico, sintaxis, semántica/tipos,
  símbolos, diagnósticos, pruebas y, por el alcance ampliado, ejecución.
- Se mantienen commits claros en `back`, revisión mediante Pull Request y
  Squash and merge. No se hará integración automática ni reescritura destructiva.

### Recorrido pendiente y criterios de implementación

1. Punto 3: justificar la tecnología y organizar módulos conforme se necesiten.
2. Punto 4: conectar acciones definidas sin inventar comportamientos. Precisar
   destino/formato de Guardar y alcance/límites de Aumentar texto. Ejecutar y
   Detener solo podrán darse por terminados con el motor real disponible.
3. Punto 5: editor editable y comunicación con respuesta estructurada de estado,
   resultados y diagnósticos (mensaje, etapa, línea y columna cuando corresponda).
   Conservar código ante errores y comunicar vacío, procesamiento y fallos de
   conexión. Señalar errores con inversión de colores y texto accesible.
4. Punto 6: solicitar la lectura del PDF local `docs/referencias/A5 Reglas de tipos de datos.pdf`
   en ese momento, contrastarlo con el plan y centralizar compatibilidad de tipos.
   El PDF está excluido de Git y NO se ha leído; otro equipo deberá recibirlo
   por separado. No estará disponible al clonar el repositorio.
5. Punto 7: tokens con categoría, texto original y ubicación; errores léxicos
   para símbolos y literales inválidos, sin validar tipos en esta fase.
6. Punto 8: gramática y AST con precedencia y paréntesis. Consultar lo que falte
   sobre literales, mayúsculas, ámbitos, delimitadores y estructuras, sin
   presentar propuestas como reglas aprobadas. Los iconos no definen sintaxis.
7. Punto 9: semántica y tabla de símbolos, distinguiendo comprobaciones estáticas
   de controles en ejecución. La inicialización debe considerar condicionales
   y ciclos; los valores recibidos con Leer requieren validación en ejecución.
8. Alcance ampliado: motor de ejecución con entrada/salida, controles de tipos
   y división/módulo por cero, detención real y límites. Aún no está implementado.
9. Punto 10 y cada cierre: casos válidos e inválidos, recorrido editor-backend,
   pruebas de ejecución, teclado y lector de pantalla; documentar resultados
   reales y limitaciones antes de proponer la integración.

El punto 6 deberá contrastar con el PDF estos requisitos del plan: ENTERO,
REAL, TEXTO, CARACTER y BOOLEANO; división numérica con resultado REAL; orden
numérico e igualdad compatible; Y/O/NO booleanos; asignación `<-` con promoción
ENTERO a REAL, nunca inversa; concatenación solo TEXTO con TEXTO; Leer compatible
y Escribir con varios valores; declaración previa, tipo fijo y sin redeclaración
en el mismo ámbito; condiciones booleanas en Si/Mientras; módulo entero;
prohibición de división/módulo por cero y uso sin inicializar; literales,
operadores unarios y agrupación. No heredar conversiones del lenguaje anfitrión.
Esta lista registra el plan, no afirma que el PDF ya haya sido verificado.

### Validaciones y siguiente paso

- Se confirmó inicio limpio en `back` y exclusión del PDF con `git check-ignore`.
- Esta etapa solo cambia documentación; no se ejecutaron pruebas funcionales,
  navegador ni lector de pantalla. Las validaciones históricas no certifican
  accesibilidad ni funcionamiento de características todavía inexistentes.
- Se registrará el cierre en un commit local sin push. No se han cambiado
  archivos de aplicación, instalado dependencias ni leído el PDF.
- Siguiente paso: punto 3, revisar el entorno técnico y justificar la tecnología
  del backend antes de introducir dependencias o crear módulos.

## Actualización — etapa funcional, punto 1 (2026-09-09)

Esta sección actualiza el estado vigente; las secciones posteriores conservan
los antecedentes de la maqueta y no describen necesariamente el estado actual
de las ramas.

- Objetivo acordado: habilitar edición, análisis léxico, sintáctico y semántico,
  y ejecución real de pseudocódigo con `Leer`, `Escribir` y detención del programa.
- Solo se ha autorizado e implementado el punto 1 de preparación; no se ha
  iniciado la implementación funcional ni se han introducido dependencias.
- Se revisaron las instrucciones disponibles, este contexto y el estado local.
  Al iniciar, la rama era `front` y el único archivo no rastreado era el PDF A5;
  no había modificaciones en archivos rastreados.
- Se excluyó `/docs/referencias/A5 Reglas de tipos de datos.pdf` mediante `.gitignore`.
  El PDF permanece local y no se ha leído: su análisis queda para el punto 6.
- Se actualizaron las referencias mediante `git fetch origin`. Se comprobó
  que `origin/main` contiene el frontend de `front` sin diferencias, en el
  commit `aade6e8` (`Merge pull request #1 from Airusuwu/front`). Esto reemplaza
  el antecedente de que el frontend todavía no estaba integrado en `main`.
- `main` local se actualizó mediante avance rápido desde `origin/main` y
  `back` incorporó `main` también mediante avance rápido, sin conflictos.
  La exclusión del PDF se conservó durante ambos cambios de rama.
- Rama de trabajo vigente: `back`. No se modificó el código del frontend ni
  del backend, no se sobrescribió trabajo y no se creó un nuevo Pull Request.
- Validaciones: exclusión del PDF con `git check-ignore`, comparación del
  frontend entre ramas y comprobación de los avances rápidos de Git.
  No se ejecutaron pruebas funcionales: esta etapa solo prepara el repositorio.
- El cierre se registra en un commit local; no se realiza push en este punto.
- Próximo paso: punto 2, revisar la documentación para la nueva etapa y
  ampliar el contexto. Siguen pendientes tecnología, gramática completa,
  reglas del PDF, analizadores, motor de ejecución y pruebas de accesibilidad.
- La futura integración conserva el flujo acordado de Pull Request y
  Squash and merge; no se integra automáticamente a `main`.

## Propósito y alcance actual

Nexia será una interfaz accesible para escribir y ejecutar pseudocódigo. La
entrega actual es únicamente una maqueta visual adaptable con HTML y CSS; no
incluye JavaScript funcional ni backend.

## Tecnologías y estructura

- HTML semántico en `frontend/index.html`.
- CSS general en `frontend/assets/css/base.css`.
- CSS de interfaz en `frontend/assets/css/components.css`.
- Recursos estáticos en `frontend/assets/`.
- Documentación en `docs/` y backend reservado en `backend/`.

## Flujo de ramas

- `main`: versión estable.
- `front`: frontend y documentación relacionada; es la rama activa.
- `back`: backend y documentación relacionada.
- Los cambios terminados se proponen mediante Pull Request hacia `main` y se revisan antes de usar **Squash and merge**.

## Estado actual

- Repositorio privado: `https://github.com/Airusuwu/Comp_Nexia`.
- Rama activa: `front`, sincronizada con `origin/front` al iniciar esta mejora.
- Último commit relevante disponible al iniciar las mejoras: `60a2056 docs: registrar cierre y mejoras pendientes`.
- Estructura inicial y exclusiones de Git creadas.
- Documentación del punto 4 completada.
- `GUIA_GIT.md` completada para el flujo de colaboración del proyecto.
- Referencia visual guardada sin cambios en `docs/referencias/nexia-referencia.png`.
- Referencia analizada y guía de diseño ajustada a su paleta, composición y jerarquía.
- Maqueta visual de escritorio implementada con HTML y CSS.
- Encabezado, acciones, editor, estructuras, resultado y error incluidos como contenido estático.
- Diseño adaptable completado para escritorio, tableta y celular.
- Estados de `hover`, foco y pulsación definidos; movimiento reducido respetado.
- Validación visual y técnica del punto 9 completada sin defectos bloqueantes.
- No existe JavaScript ni lógica funcional o de backend.
- No hay cambios integrados en `main` después del commit inicial.
- El usuario decidió no abrir todavía el Pull Request porque realizará mejoras adicionales.
- El trabajo continúa en `front`; no se creó ni integró ningún Pull Request.
- Se eliminaron del encabezado los controles decorativos de minimizar, maximizar y cerrar, junto con sus SVG y estilos sin uso.

## Validaciones y pendientes

- Se verificó que `main`, `front` y `back` existen localmente y en GitHub.
- La referencia mide 1672 × 941 px y su copia coincide con el archivo recibido.
- La revisión por localhost solicitada por el usuario quedó completada y verificada.
- Se comprobaron 1440 × 900, 1024 × 768 y 390 × 844 en un navegador.
- No se detectó desplazamiento horizontal global; el editor usa desplazamiento interno en celular.
- Se confirmó foco visible mediante teclado y controles anunciados como no disponibles.
- La comparación final también se realizó a 1672 × 941, tamaño de la referencia.
- No se detectaron textos cortados, superposiciones, identificadores duplicados ni errores de consola.
- Las dos hojas CSS respondieron con HTTP 200 y los 19 usos de iconos SVG resolvieron correctamente.
- La revisión confirmó 0 scripts y un backend reservado únicamente con `.gitkeep`.
- La revisión de navegador se realizó en Edge/Chromium; no se ejecutaron pruebas en Firefox o Safari ni una auditoría WCAG completa.

## Próximos pasos de la maqueta inicial — histórico

La siguiente lista corresponde al trabajo anterior a la integración del
frontend y del backend. Los PR indicados ya se fusionaron; consulta los
«Próximos pasos vigentes» al inicio de este archivo.

1. Recopilar e implementar las mejoras adicionales indicadas por el usuario en `front`.
2. Repetir las validaciones visuales y técnicas después de los cambios.
3. Actualizar este contexto y confirmar que `front` esté sincronizada con GitHub.
4. Abrir el Pull Request de `front` hacia `main` únicamente cuando el usuario lo autorice.
5. Mantener pendiente la integración y usar **Squash and merge** después de la revisión.
