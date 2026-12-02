# 📋 Bitácora de Errores y Guía de Prevención — GolfeAR

Este documento registra los errores encontrados a lo largo del desarrollo de la aplicación, su causa raíz, la solución aplicada y las reglas obligatorias para evitar que se repitan en futuras iteraciones.

---

## ⚡ Reglas de Oro (Checklist rápido antes de cada commit/deploy)

1. **Sintaxis limpia**: Ejecutar siempre `node -c app.js` antes de comitear.
2. **Declaraciones al inicio**: Declarar e inicializar todas las variables `let` y `const` al inicio de su bloque o antes de cualquier lectura/condición.
3. **Funciones estándar + Window**: Toda función llamada desde HTML (`onclick="..."`) o desde otros módulos debe declararse con `function nombre() {}` y exportarse explícitamente con `window.nombre = nombre;`.
4. **IDs únicos en HTML**: Nunca repetir un `id` en el DOM; `document.getElementById` solo captura el primer nodo.
5. **Cache-busting obligatorio**: Incrementar el query string `v=XXX` en `index.html` tanto para `styles.css` como para `app.js` en cada despliegue a producción.

---

## 1. Errores de JavaScript y Ejecución

### 1.1 Temporal Dead Zone (TDZ) con `let` / `const`
* **Síntoma:** Al tocar botones como "Ver Detalle" o "Ver vs Compañero", la aplicación no respondía en absoluto y el modal no abría.
* **Causa Raíz:** En `setSelectedRoundForCard`, se evaluó la condición `if (holeTimes) { ... }` en la línea 2669, pero la variable estaba declarada más abajo en la línea 2707 con `let holeTimes = null;`. En JavaScript, acceder a una variable de bloque antes de su inicialización arroja un `ReferenceError: Cannot access 'holeTimes' before initialization` que interrumpe la ejecución de toda la función.
* **Solución aplicada:** Mover la extracción y parseo de `roundFir` y `holeTimes` a la parte superior de la función, antes de que cualquier bloque o `dateEl` intente consumirlos.
* **Regla preventiva:**
  ```javascript
  // ❌ INCORRECTO: uso antes de declarar
  if (datos) { procesar(datos); }
  let datos = extraerDatos();

  // ✅ CORRECTO: extraer primero, consumir después
  const datos = extraerDatos();
  if (datos) { procesar(datos); }
  ```

---

### 1.2 Declaración de Funciones: `window.fn` vs Declaración Léxica
* **Síntoma:** `ReferenceError: viewScorecard is not defined` al invocar `viewScorecardCompare()`.
* **Causa Raíz:** La función fue asignada únicamente como propiedad de ventana: `window.viewScorecard = function(id) { ... }`. Al llamarla directamente desde otra función interna como `viewScorecard(roundId)`, en ciertos contextos o bundles no se encuentra en el scope léxico.
* **Solución aplicada:** Declarar la función con la sintaxis clásica de función (que tiene hoisting completo) y asignarla en `window`:
  ```javascript
  function viewScorecard(roundId) {
    // Lógica...
  }
  window.viewScorecard = viewScorecard;
  ```

---

### 1.3 Funciones Utilitarias no Declaradas o Invocadas Prematuramente
* **Síntoma:** La pantalla principal no cargaba tarjetas de historial ni calculaba KPIs debido a errores como `updateLiveTimer is not defined` o `formatDate is not defined`.
* **Causa Raíz:** Funciones invocadas durante el arranque o en event listeners antes de que el script las interpretara, o eliminadas accidentalmente en refactorizaciones de UI.
* **Regla preventiva:** Las funciones utilitarias globales (`formatDate`, `openModal`, `closeModal`, `showToast`, cálculos de HCP) deben residir en la parte superior del archivo o garantizarse con hoisting estándar antes de las rutinas de inicialización (`DOMContentLoaded`).

---

## 2. Errores de DOM y Eventos

### 2.1 IDs Duplicados en el DOM
* **Síntoma:** El botón de GPS en la pantalla de juego no reaccionaba al tacto.
* **Causa Raíz:** Existían dos elementos `<button>` distintos con el mismo atributo `id="btn-live-gps"` (uno en el header/resumen y otro en la barra de acciones hero). `document.getElementById('btn-live-gps')` solo vinculaba el listener al primero, dejando al segundo completamente inerte.
* **Solución aplicada:**
  1. Dar IDs descriptivos y únicos a cada elemento (`btn-live-gps-hero`, `btn-live-gps-top`).
  2. Implementar delegación de eventos por clase o atributos de datos (`data-action="open-gps"`).
  3. Agregar fallbacks globales en `window` para llamadas inline si es necesario.

---

### 2.2 Event Bubbling y Disparo Cruzado de Eventos
* **Síntoma:** Al seleccionar jugar desde blancas/azules tocando la distancia en yardas, cambiaba el color de tee en vez de abrir el rangefinder GPS.
* **Causa Raíz:** El badge de distancia estaba anidado dentro del contenedor que cicla los tees de salida, y el click burbujeaba hacia el contenedor padre.
* **Solución aplicada:**
  - Separar los contenedores o usar `e.stopPropagation()` explícitamente en el elemento hijo para cortar la propagación del evento.

---

### 2.3 IDs Inexistentes en Creación de Cancha Personalizada (`handleAddCourseSubmit`)
* **Síntoma:** Al completar el formulario "Añadir Cancha Personalizada" y tocar "Crear Cancha", no sucedía nada o fallaba sin guardar la cancha.
* **Causa Raíz:** `handleAddCourseSubmit()` referenciaba elementos inexistentes en `index.html`:
  1. `document.getElementById('course-par').value` (el nodo real es el `<div id="course-par-display">`), lanzando `TypeError` fuera del `try/catch`.
  2. `document.getElementById('course-par-h' + i).value`, cuando la grilla de pars (`renderCustomParsGrid`) usa botones que actualizan el array en memoria `activeCustomCoursePars`.
  3. `closeModal('modal-add-course')` en lugar del ID real `'modal-course'`.
* **Solución aplicada:**
  - Leer los pars directamente desde `activeCustomCoursePars`, eliminar la lectura de `#course-par`, cerrar y resetear `'modal-course'`, y agregar acceso directo `+ Nueva Cancha` también desde el panel de "Jugar" (`#live-course-select`).

---

## 3. Errores de Lógica de Negocio y Datos

### 3.1 Pantalla en Blanco por Estado Vacío no Manejado en Dropdowns
* **Síntoma:** Al ingresar a la pestaña "Duelos vs Amigos", la pantalla quedaba completamente negra/vacía sin mostrar el selector ni el estado vacío.
* **Causa Raíz:** En `populateDuelosCompanions()`, cuando había amigos disponibles (`namesSet.size > 0`) pero aún no se había seleccionado ninguno (`!currentVal`), la condición `else if (namesSet.size > 0 && !currentVal)` estaba vacía, dejando ambos contenedores (`duelo-dashboard` y `duelo-empty-state`) con `display: none`.
* **Solución aplicada:** Auto-seleccionar automáticamente al primer amigo de la lista al cargar y renderizar la comparativa de inmediato:
  ```javascript
  if (namesSet.has(currentVal)) {
    select.value = currentVal;
    renderDueloComparison(currentVal);
  } else if (namesSet.size > 0) {
    const firstFriend = Array.from(namesSet).sort()[0];
    select.value = firstFriend;
    renderDueloComparison(firstFriend);
  } else {
    document.getElementById('duelo-dashboard').style.display = 'none';
    document.getElementById('duelo-empty-state').style.display = 'block';
  }
  ```

---

### 3.2 Fragilidad en Regex de Parseo de Notas
* **Síntoma:** Salidas que tenían compañeros registrados no mostraban el botón "👥 Ver vs Compañero" en el historial.
* **Causa Raíz:** La expresión regular exigía estrictamente el formato hoyo a hoyo `[H:6,6,12,...]`. Si una salida fue grabada sólo con golpes totales `(85 golpes, +13)` o tenía variaciones de codificación en caracteres especiales (`Compañeros` vs `Compaeros` vs `Compañeros`), el regex fallaba y devolvía un arreglo vacío.
* **Solución aplicada:**
  - Hacer opcional el bloque de hoyos con `(?:\[H:([0-9,]+)\])?`.
  - Admitir caracteres con o sin tildes/eñes: `Compa(?:ñ|\uFFFD|n)?eros:`.

---

### 3.3 Valores Nulos o Indefinidos en Datos de Partidas
* **Síntoma:** Errores `TypeError: Cannot read properties of undefined (reading 'toFixed')` al renderizar salidas manuales o importadas.
* **Causa Raíz:** Asumir que `round.scoreDifferential`, `round.course.courseRating` o `round.course.slopeRating` siempre existen.
* **Solución aplicada:** Operador de encadenamiento opcional y valores por defecto defensivos:
  ```javascript
  const diffVal = (round.scoreDifferential !== undefined && round.scoreDifferential !== null) 
    ? round.scoreDifferential.toFixed(1) 
    : '-';
  ```

---

### 3.4 Inversión de Tarjetas y Suplantación en Partidas Multijugador en Vivo
* **Síntoma:** Al terminar una partida multijugador en vivo con un compañero (ej. Patricio Ferrari jugando con Ignacio Gelosi en San Isidro Labrador), el usuario veía su propia tarjeta guardada con los golpes del compañero, y en las notas figuraba él mismo listado como compañero (`Compañeros: Patricio Ferrari`).
* **Causas Raíz:**
  1. **Índice erróneo al finalizar:** En `finishLiveRound()`, se utilizaba `lobbyActivePlayerIndex` para determinar qué jugador guardar y a quién marcar como `finished`. Si el usuario había tocado la pestaña del compañero para ver su tarjeta antes de terminar, `lobbyActivePlayerIndex` apuntaba al compañero. Al presionar "Terminar Salida", se guardaban los golpes del compañero en la cuenta del usuario, se marcaba al compañero como finalizado en la nube (dejando al usuario incompleto), y se filtraba al compañero para generar las notas, convirtiendo al usuario en su propio compañero.
  2. **Emparejamiento ambiguo en conciliación de lobbies:** En `reconcileFinishedLobbiesWithRounds()`, se buscaba la ronda en el historial solo por `courseId` y fecha (`date`). Cuando se jugaban dos salidas el mismo día en la misma cancha (ej. Ida de 9 hoyos y Vuelta de 9 hoyos), ambas coincidían con la misma ronda. Además, solo se actualizaba si `matchingRound.totalStrokes !== myTotalStrokes`; al empatar ambos jugadores con 56 y 57 golpes, nunca corregía los golpes invertidos hoyo a hoyo.
  3. **Falta de aviso visual en la vista de compañero:** Al cambiar de pestaña no había ninguna indicación visible de que la pantalla estaba en modo "solo lectura" viendo la tarjeta del rival.
* **Solución aplicada:**
  - En `finishLiveRound()`, resolver SIEMPRE `const myIdx = getMyPlayerIndexInLobby()`. Si el usuario estaba visualizando la tarjeta de un compañero, reasignar automáticamente los arreglos `liveStrokes`, `livePutts` y `livePenalties` a los del usuario antes de guardar y computar estadísticas.
  - Al generar `companionNotes`, filtrar explícitamente por `idx !== myIdx` para garantizar que el usuario nunca pueda figurar como su propio compañero.
  - En `reconcileFinishedLobbiesWithRounds()`, emparejar verificando la modalidad y el rango de hoyos jugados (`isSameHoleRange` para hoyos 1-9 vs 10-18) y verificar `strokesDiffer` para sincronizar golpes aunque los totales coincidan. Purgar notas invertidas (`Compañeros: Patricio Ferrari`).
  - Añadir banner persistente `#live-peer-view-banner` (`Viendo tarjeta de [Nombre] (Solo lectura)`) con botón directo de 1 clic `Mi Tarjeta` (`returnToMyLiveScorecard()`).

---

### 3.5 Discrepancia de Par Relativo (+19 vs +21) y Desalineación en Comparación de 9 Hoyos
* **Síntomas:**
  1. La tarjeta en el listado de historial marcaba `+19`, pero al abrir el detalle ("Ver Detalle") la tabla de hoyos marcaba `+21`.
  2. Al presionar "Ver vs Compañero" en una salida de 9 hoyos de vuelta, la pantalla mostraba al usuario vacío en la ida (con todos `-`) y al compañero vacío en la vuelta.
* **Causas Raíz:**
  1. **Discrepancia en el par jugado (`playedPar`):** En San Isidro Labrador (CASI, par 71), los 9 hoyos de vuelta (10 al 18) suman par 35 (`4+3+5+4+4+3+4+4+4`), mientras que los de ida (1 al 9) suman par 36 (`4+4+3+5+4+4+3+5+4`). El valor estático `round.playedPar` se había guardado con 37 (`56 - 37 = +19`), mientras que el modal calculaba la suma dinámica de `holesPar` de los hoyos jugados (`56 - 35 = +21`).
  2. **Arreglo de 9 elementos asignado a hoyos 1-9 en comparación:** La cadena de notas multijugador guardaba los 9 hoyos jugados como `[H:7,7,7,6,5,6,7,7,4]`. Al parsear, el arreglo de 9 elementos se colocaba en los índices `0` al `8` (Ida). Al contrastar contra los golpes del usuario (que estaban en los índices `9` al `17`, Vuelta), la tabla comparativa intentaba renderizar ambas mitades, dejando al usuario con 0 en la ida y al compañero con `undefined` en la vuelta. Además, en la fila del usuario se omitían las multas para el golpe neto por hoyo.
* **Solución aplicada:**
  - En `renderHistoryTable()` y `setSelectedRoundForCard()`, computar `playedPar` SIEMPRE sumando dinámicamente los valores de `round.course.holesPar` correspondientes a los hoyos efectivamente jugados (`strokes[i] > 0`).
  - Corregir en `ensureCostaRoundsInjected()` el par de la vuelta de CASI a 35 (`56 - 35 = +21`) y el de la ida a 36 (`57 - 36 = +21`).
  - En `getCompanionsFromRound()` y `renderCardComparisonTable()`, detectar si el arreglo de golpes del compañero tiene 9 elementos y el usuario jugó la vuelta (`strokes.slice(0,9)` en 0 y `strokes.slice(9,18)` con datos): desplazar automáticamente los 9 golpes del compañero a los índices `9` a `17` anteponiendo 9 ceros.
  - Asegurar que `finishLiveRound()` y `reconcileFinishedLobbiesWithRounds()` serialicen `[H:...]` con 18 posiciones canónicas.
  - En `renderCardComparisonTable()`, sumar las penalidades a los golpes del usuario (`rawStroke + pen`) para reflejar los golpes netos correctos en cada hoyo y en el total acumulado.

---

## 4. Errores de UI Móvil y Responsive

### 4.1 Desborde Vertical y Scroll no Deseado en la Pantalla "Jugar"
* **Síntoma:** En dispositivos móviles, la pantalla de juego en vivo requería scrollear hacia abajo, tapaba los botones de "Terminar Ronda" y mostraba dos veces la barra de hoyos.
* **Causa Raíz:** Contenedores con alturas dinámicas excesivas, padding acumulado y falta de contención en el viewport.
* **Solución aplicada:**
  - Unificar la vista en una sola tarjeta "Hero" compacta sin scroll (`overflow: hidden`).
  - Distribuir putts y multas en dos columnas compactas con títulos superiores y contadores inferiores.
  - Asegurar que la barra de hoyos (1 al 9 o 1 al 18) quepa completa en pantalla mediante flexbox con `flex: 1` y tamaños de fuente adaptables.

---

### 4.2 Desigualdad en Tamaños de Botones de Navegación
* **Síntoma:** Los botones "Anterior" y "Siguiente" tenían anchos y rellenos asimétricos.
* **Solución aplicada:** Clases utilitarias con `flex: 1`, `min-height: 48px` (estándar táctil WCAG) y centrado idéntico en padding y tipografía.

---

## 5. Sensores y Geometría (GPS & Geolocation)

### 5.1 Inexactitud y Saltos en Lecturas de Distancia GPS
* **Síntoma:** El telémetro GPS mostraba fluctuaciones erráticas de distancia (+/- 30 yardas) entre mediciones consecutivas.
* **Causa Raíz:** Lecturas de señal única con alta incertidumbre de precisión (`accuracy > 30m`) tomadas de inmediato desde la caché del navegador.
* **Solución aplicada:**
  - Configurar `{ enableHighAccuracy: true, maximumAge: 0, timeout: 10000 }`.
  - Descartar muestras con precisión pobre (`accuracy > 25m`).
  - Implementar muestreo con promedio de coordenadas cuando el usuario presiona "Medir Tiro" para estabilizar el punto de impacto.

---

### 4.3 Desfase de Hoyos en Comparativa vs Compañero (Ida vs Vuelta)
* **Síntoma:** Al comparar una salida de 9 hoyos jugada en la vuelta (hoyos 10 al 18), un jugador aparecía vacío en la ida y el compañero en la vuelta, o los golpes del compañero aparecían asignados a los hoyos 1-9 en lugar de 10-18.
* **Causa Raíz:** En las notas de la ronda (`[H:g1,g2,...]`), el array del compañero para 9 hoyos se guardaba con longitud 9 o no se contemplaba el offset cuando la ronda se jugaba en la segunda vuelta (`startHole: 10`). Al parsear y volcar en la tabla comparativa de 18 columnas, se alineaba por defecto a los índices 0-8.
* **Solución aplicada:**
  - Si la ronda del usuario es de la vuelta (`slice(9,18)` tiene datos y `slice(0,9)` son ceros), y el array del compañero tiene 9 elementos, se rellena con 9 ceros adelante (`[0,0,0,0,0,0,0,0,0, ...companionHoles]`).
  - Para rondas completas de 18 hoyos, asegurar que el array tenga exactamente los 18 elementos concatenados de Ida y Vuelta.

---

### 4.4 Discrepancia de Par en Tarjeta vs Detalle (+19 vs +21)
* **Síntoma:** La tarjeta de historial mostraba "+19" en la etiqueta de resumen, pero al abrir el detalle de la tarjeta figuraba "+21".
* **Causa Raíz:** La tarjeta de historial calculaba el score relativo usando el par estático de la cancha (`course.par` = 71 o 72), mientras que para salidas de 9 hoyos solo se jugaron par 35 o 36. O bien `playedPar` almacenado en la base de datos difería de la suma real de los pares de los hoyos completados.
* **Solución aplicada:** Calcular dinámicamente `playedPar` sumando `holesPar[h]` para cada hoyo jugado con golpes > 0 tanto en el cálculo de la tarjeta de historial como en el modal de detalle, garantizando paridad exacta.

---

### 5.4 Reconciliación de Salas Divididas (Ida y Vuelta) vs Ronda Unificada de 18 Hoyos
* **Síntoma:** Al unificar manualmente dos salidas de 9 hoyos jugadas el mismo día (Ida y Vuelta) en una única tarjeta oficial de 18 hoyos, la función `reconcileFinishedLobbiesWithRounds()` volvía a descargar las dos salas terminadas de Supabase (`G-AR4F` y `G-KAZ4`) y reinyectaba las dos salidas de 9 hoyos divididas.
* **Causa Raíz:** La sincronización con salas remotas (`golf_lobbies`) no contemplaba si el usuario ya poseía una ronda de 18 hoyos (`strokes` en ida y vuelta) para esa misma cancha y fecha.
* **Solución aplicada:** Añadir una comprobación en `reconcileFinishedLobbiesWithRounds()`: si ya existe una ronda de 18 hoyos jugados para esa cancha y fecha, se omite la re-creación de rondas de 9 hoyos separadas.

---

### 4.5 Omisión de Penalidades en el Resumen Total de Comparativa vs Compañero
* **Síntoma:** Al comparar la tarjeta vs un compañero, la tabla hoyo por hoyo mostraba un total neto (ej: Tú: 61, Juan: 52, Diferencia +9), pero la barra inferior de resultado decía "Juan ganó por 4 golpes" y "Tú: 56 vs Juan: 52".
* **Causa Raíz:** En `renderCardComparisonTable()`, la suma del subtotal de hoyos sumaba correctamente `rawStroke + penalty`, pero el acumulador final `totalUserAll` solo sumaba `userStrokes[i]` sin añadir `round.penalties[i]`. En consecuencia, la diferencia final se calculaba contra los golpes brutos sin multas (56 - 52 = 4 en vez de 61 - 52 = 9).
* **Solución aplicada:** Añadir `const pen = (round.penalties && round.penalties[i]) ? round.penalties[i] : 0; totalUserAll += (rawS > 0 ? (rawS + pen) : 0);` en el cálculo del badge final.

---

### 5.5 Carrera de Escritura (Race Condition) en Partidas Multijugador en Vivo
* **Síntoma:** Durante una ronda con 3 o más jugadores, algunos jugadores reportaban que no veían los golpes de otros compañeros, o que ciertos hoyos aparecían en 0 o vacíos.
* **Causa Raíz:** Cada cliente que registraba un golpe ejecutaba `executeLobbyDatabaseUpdate()` enviando su copia local completa del array `players`. Si Player A y Player B anotaban al mismo tiempo, la escritura de A sobreescribía los golpes recién cargados por B en Supabase antes del siguiente ciclo de polling.
* **Solución aplicada:** Antes de actualizar el lobby en Supabase, `executeLobbyDatabaseUpdate()` consulta el registro remoto más reciente, fusiona únicamente la posición del jugador local (preservando los hoyos y datos de los demás jugadores) y luego guarda el array combinado.

---

### 5.6 Reconciliación Incompleta de Notas con Múltiples Compañeros
* **Síntoma:** Si el primer compañero de la lista (índice 0) ya había registrado sus golpes, los golpes o actualizaciones de los demás compañeros (índices 1+) no se sincronizaban en las notas de la tarjeta local.
* **Causa Raíz:** La condición evaluaba `!currentNotes.includes(companionScores[0])`. Si el primer compañero coincidía, la función asumía que no había cambios, ignorando si el segundo o tercer compañero habían sumado nuevos hoyos.
* **Solución aplicada:** Comparar la cadena completa de compañeros `currentCompText !== targetCompText`, garantizando que cualquier cambio en cualquier compañero fuerce la actualización.

---

### 5.7 Acceso a Salas Finalizadas y Marcador Grupal en Vivo
* **Síntoma:** Al abrir un enlace de una partida finalizada (?lobby=CODE), aparecía una alerta bloqueante de que la sala había terminado y no se podía ver ningún score. Además, durante el juego en vivo solo se podía ver un jugador y un hoyo a la vez.
* **Causa Raíz:** `joinMultiplayerLobby()` abortaba la ejecución si `status === 'finished'`. No existía un modal dedicado para desplegar la tabla completa de posiciones.
* **Solución aplicada:** 
  1. Si la partida está finalizada, abre directamente el modal con la tabla de posiciones completa de todos los jugadores.
  2. Se añadió el botón "📊 Marcador Grupal" en vivo que despliega la tarjeta completa hoyo por hoyo de todos los participantes simultáneamente.

---

## 6. Despliegue y Caché

### 6.1 Caché Persistente en Navegadores Móviles
* **Síntoma:** Tras corregir un bug y desplegar a Vercel, el usuario seguía experimentando el error en su celular hasta que borraba datos de navegación manualmente.
* **Causa Raíz:** Service Workers o cabeceras agresivas de caché de navegadores móviles para archivos estáticos (`app.js`, `styles.css`).
* **Solución obligatoria:**
  - En cada despliegue, actualizar el número de versión en `index.html`:
    ```html
    <link rel="stylesheet" href="styles.css?v=125">
    ...
    <script src="app.js?v=125"></script>
    ```

---

## 🛠️ Herramientas de Verificación Local

Antes de hacer `git push`:
```powershell
# 1. Validar sintaxis completa de JavaScript
node -c app.js

# 2. Comprobar que no hay errores de inicialización o llamadas nulas
node -e "const fs = require('fs'); eval(fs.readFileSync('app.js', 'utf8'));"
```
