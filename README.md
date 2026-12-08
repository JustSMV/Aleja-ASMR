# Aleja ASMR

Clínica ASMR de limpieza extrema para el navegador: extracciones en nariz y mejilla, manos y uñas, pies, objetos súper sucios y casos raros con gusanos (espalda de ogro, dedo infestado, ojo monstruoso). Es un sitio 100 % estático (HTML, CSS y JavaScript) sin dependencias ni comando de build, optimizado para iPhone (Safari táctil) y MacBook (trackpad o ratón).

## Estructura

```
index.html          Página principal
admin.html          Buzón privado para leer las ideas y comentarios (requiere clave)
api/feedback.js     Función de Vercel que guarda los comentarios (Upstash Redis)
styles.css          Estilos y temas
game.js             Motor del juego (Canvas, Pointer Events, Web Audio, localStorage)
assets/brand/       Logo bordado e íconos (favicon y pantalla de inicio del iPhone)
assets/cats/        GIF o imágenes opcionales de reacciones de gatos
```

Todas las rutas son relativas (`./...`), así que funciona en la raíz del dominio o en una subcarpeta.

## Cómo se juega

Primer plano realista: cada caso es un mapa de relieve iluminado píxel a píxel (poros, brillo de grasa, sombras y translucidez de la piel). No hay fases obligatorias: eliges el utensilio que quieras y el contador **Limpio %** sube a medida que avanzas. Cuando quieras, toca **Terminar**.

**Nariz y espalda de ogro (7 utensilios):**

1. **Toalla tibia**: ablanda los tapones y la piel queda húmeda.
2. **Extractor**: mantén presionado sobre un punto; la piel se eleva y el tapón sale poco a poco.
3. **Succionador**: aspira todo lo que está debajo (Débil, Normal o Fuerte; el fuerte enrojece más).
4. **Pinza**: termina los tapones profundos que asoman, saca vellos y gusanos tirando despacio.
5. **Tira de poros**: colócala, espera a que se seque y despégala desde un extremo; al final ves todo lo que arrancó.
6. **Toallita**: limpia el sebo que quedó sobre la piel y la grasa.
7. **Algodón frío**: calma la rojez y cierra los poros.

Al terminar hay un **cuidado final** opcional (loción y mascarilla) y una foto de **antes y después**.

**Manos, pies, dedo, zapatilla, sartén y ojo:** agua tibia o gotas, cepillo, raspador, pinza (si hay gusanos), toallita y crema o pulidor.

**Cámara:** pellizca con dos dedos para acercar y mover (en MacBook, pellizca el trackpad o usa la rueda). **Luz** cambia la dirección de la luz y **Centrar** vuelve a la vista inicial.

**Ajustes:** deslizadores de realismo, tamaño y color de los puntos, sebo, poros, rojez, brillo, dureza, largo, profundidad, tapones gigantes y vellos; calidad de imagen (usa **Ligera** si va lento), posición del utensilio (encima o bajo el dedo) y vibración.

### Dificultad

Fácil (x0.75 monedas), Normal (x1), Difícil (x1.4, desde el nivel 2) y Extremo (x2, desde el nivel 5 o por 400 monedas). Sube la cantidad de impurezas y suciedad, el tiempo de extracción, el castigo por maltratar la zona, la frecuencia de retos y gusanos y la sensibilidad al tirar de ellos.

### En qué se usan las monedas

- **Potenciadores** de un solo uso: Lupa (resalta lo que falta), Guantes suaves (sin irritación ni gusanos rotos durante 15 s), Vapor turbo (salta la preparación) e Imán (+50 % de monedas).
- **Casos nuevos** antes de llegar a su nivel y la dificultad **Extremo**.
- **Apariencias** de los 5 utensilios, **temas** y **mejoras** permanentes.

### Retos de patrón

Aparecen en algunas partidas, no en todas (desde el nivel 2): extraer en orden numerado, memorizar el orden, limpiar por zonas o "primero todas las costras". Superarlos da monedas extra.

### Medallas y récords

Puntuación sobre 100: completado (50), cuidado sin maltratar la zona (30), acabado final (10) y rapidez (10). Medallas: Bronce 50+, Plata 70+, Oro 85+, S 95+. Se guardan el mejor puntaje por caso, el mejor combo y la racha de cuidado.

### Misiones diarias

Tres misiones nuevas cada día, generadas con la fecha local (`YYYY-MM-DD`) como semilla. El progreso se actualiza en tiempo real, las recompensas se reclaman en Misiones y todo se reinicia solo a medianoche.

## Abrir en iPhone (Safari)

1. Abre la URL de Vercel en Safari.
2. Para pantalla completa: Compartir, luego "Agregar a pantalla de inicio". Usará el logo bordado como ícono.
3. El sonido se activa con el primer toque. En iOS 17 o superior suena aunque el interruptor de silencio esté activo; en versiones anteriores, desactívalo. Revisa también que el volumen del juego (arriba a la derecha) no esté en cero.
4. La vibración solo funciona en navegadores que la soportan (Android). Safari en iPhone no permite vibrar desde la web.

## Abrir en MacBook

Abre la URL en Safari, Chrome o Firefox. Atajos: números `1` a `7` cambian de utensilio, `Enter` termina, `L` cambia la luz, `+` / `-` acercan, `0` centra, `M` silencia y `Esc` cierra la reacción del gato.

## Guardado local

Todo se guarda automáticamente en `localStorage` con la clave `aleja-asmr:v2`: monedas, nivel, XP, utensilios y temas comprados, mejoras, ajustes, personalización, álbum (12 fotos de antes y después y gatos), misiones diarias, récords y volumen. Si existía progreso de la versión anterior (`alejas-game:v1`), se migra solo.

- Es por dispositivo y navegador: el progreso del iPhone no se sincroniza con el MacBook.
- En navegación privada o al borrar los datos del sitio, el progreso se pierde.
- Para reiniciar: `localStorage.removeItem('aleja-asmr:v2')` en la consola.

## Añadir GIF de gatos

El juego busca primero `./assets/cats/cat1.gif` a `cat8.gif` (también acepta `.webp`, `.png` o `.jpg`). Si un archivo no existe o falla, usa automáticamente una ilustración SVG animada, así nunca aparece una imagen rota.

| Archivo | Reacción |
|---|---|
| `cat1` | ¡Ohhh! (gato sorprendido tapándose la boca) |
| `cat2` | ¡Bravo! (aplausos) |
| `cat3` | Enamorado |
| `cat4` | ¡¿Qué?! (sorpresa por combo) |
| `cat5` | Impecable |
| `cat6` | Prrr... (ronroneo) |
| `cat7` | Lágrimas de alegría |
| `cat8` | Nivel S (corona) |

Usa archivos cuadrados de menos de 2 MB. Súbelos a `assets/cats/` en GitHub y Vercel los publicará en el siguiente despliegue. Usa solo GIF propios o con licencia que permita su uso.

## Buzón de ideas y comentarios

En el inicio hay un botón **Ideas y comentarios**: quien juega elige una categoría (idea nueva, caso que quiere, algo falla, le encanta), puntúa con corazones y escribe su mensaje. Si no hay conexión o el buzón no está configurado, el mensaje queda guardado en el dispositivo y se reenvía solo más tarde.

Para leerlos tú como administrador:

1. En Vercel, abre el proyecto y entra a **Storage > Create Database > Upstash for Redis** (plan gratis). Conéctalo al proyecto: Vercel agrega solas las variables `KV_REST_API_URL` y `KV_REST_API_TOKEN`.
2. En **Settings > Environment Variables**, crea `ADMIN_KEY` con una clave que solo tú sepas.
3. En **Deployments**, vuelve a desplegar el último despliegue (Redeploy) para que tome las variables.
4. Abre `https://TU-SITIO.vercel.app/admin.html`, escribe la clave y verás todos los mensajes, con filtros por categoría y opción de borrar.

El buzón guarda los últimos 500 mensajes y limita los envíos a uno cada 15 segundos por conexión.

## Subir a GitHub y desplegar en Vercel

1. En GitHub, abre el repositorio y pulsa **Add file > Upload files**. Arrastra `index.html`, `styles.css`, `game.js`, `README.md` y la carpeta `assets` completa, y pulsa **Commit changes**.
2. En vercel.com/new, pulsa **Import** junto al repositorio.
3. En Framework Preset elige **Other**, deja Root Directory en `./` y los comandos de build vacíos.
4. Pulsa **Deploy**. Cada commit nuevo en GitHub se publica solo.

## Modos y variedad (v5)

- **Clínica por días**: botón principal del inicio. Cada día llegan de 3 a 5 clientes con pedidos (prisa, piel sensible, perfeccionista, combo, gusanos, patrón). Se califican con estrellas, dejan propina y al cerrar el día hay bono y reputación. La dificultad sube con los días.
- **Jugar libre**: elige modo (Libre, Contrarreloj, Precisión, Zen) y caso. Incluye el **Jefe semanal** (semilla por semana ISO, +300 monedas una vez por semana).
- **Eventos sorpresa** en partida: punto dorado (x5 monedas), monedas dobles, cliente impaciente y gusano fugitivo.
- **Colección y logros**: impurezas descubiertas, 18 logros con recompensa y 2 casos secretos (Nariz de ogro, Pie del pantano).
- La partida termina sola al quedar completa; la cámara es fija (todo el caso a la vista, sin desplazar ni hacer zoom) y ya no se guardan fotos.
