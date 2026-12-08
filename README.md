# Aleja ASMR

Clínica ASMR de limpieza extrema para el navegador: extracciones en nariz y mejilla, manos y uñas, pies y objetos súper sucios. Es un sitio 100 % estático (HTML, CSS y JavaScript) sin dependencias ni comando de build, optimizado para iPhone (Safari táctil) y MacBook (trackpad o ratón).

## Estructura

```
index.html          Página principal
styles.css          Estilos y temas
game.js             Motor del juego (Canvas, Pointer Events, Web Audio, localStorage)
assets/brand/       Logo bordado e íconos (favicon y pantalla de inicio del iPhone)
assets/cats/        GIF o imágenes opcionales de reacciones de gatos
```

Todas las rutas son relativas (`./...`), así que funciona en la raíz del dominio o en una subcarpeta.

## Cómo se juega

Cada partida genera una escena distinta y pasa por tres fases:

| Caso | 1. Preparar | 2. Trabajo a fondo | 3. Terminar |
|---|---|---|---|
| Nariz y mejilla | Cepillo con limpiador | Lazo extractor y pinza | Gel calmante |
| Manos, pies, zapatilla, sartén | Cepillo con espuma | Raspador y cepillo | Crema o pulidor hasta brillar |

- **Lazo**: mantén presionado sobre un punto negro, comedón, punto blanco o tapón. La piel se eleva y la impureza sale poco a poco.
- **Pinza**: los tapones sebáceos profundos quedan expuestos; agárralos y tira sin soltar.
- **Raspador**: retira costras, callos, barro seco y quemado. Raspar zonas limpias irrita la piel o raya la superficie.
- **Cepillo**: enjabona, quita polvo y mugre; con espuma también quita manchas.
- **Calma**: reduce el enrojecimiento y da brillo final.

Los casos se desbloquean por nivel: Nariz, Mejilla y Manos (nivel 1), Pies (2), Zapatilla (3) y Sartén (4).

### Retos de patrón

Aparecen en algunas partidas, no en todas (desde el nivel 2): extraer en orden numerado, memorizar el orden, limpiar por zonas o "primero todas las costras". Superarlos da monedas extra.

### Medallas y récords

Puntuación sobre 100: completado (50), cuidado sin maltratar la zona (30), acabado final (10) y rapidez (10). Medallas: Bronce 50+, Plata 70+, Oro 85+, S 95+. Se guardan el mejor puntaje por caso, el mejor combo y la racha de cuidado.

### Misiones diarias

Tres misiones nuevas cada día, generadas con la fecha local (`YYYY-MM-DD`) como semilla. El progreso se actualiza en tiempo real, las recompensas se reclaman en Misiones y todo se reinicia solo a medianoche.

## Abrir en iPhone (Safari)

1. Abre la URL de Vercel en Safari.
2. Para pantalla completa: Compartir, luego "Agregar a pantalla de inicio". Usará el logo bordado como ícono.
3. Toca la pantalla una vez para activar el sonido. Si no se oye, desactiva el interruptor de silencio del iPhone (Safari silencia Web Audio en modo silencio).
4. La vibración solo funciona en navegadores que la soportan (Android). Safari en iPhone no permite vibrar desde la web.

## Abrir en MacBook

Abre la URL en Safari, Chrome o Firefox. Atajos: `1` / `2` cambian de utensilio, `Enter` pasa de fase, `M` silencia y `Esc` cierra la reacción del gato.

## Guardado local

Todo se guarda automáticamente en `localStorage` con la clave `aleja-asmr:v2`: monedas, nivel, XP, utensilios y temas comprados, mejoras, personalización, álbum de gatos, misiones diarias, récords y volumen. Si existía progreso de la versión anterior (`alejas-game:v1`), se migra solo.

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

## Subir a GitHub y desplegar en Vercel

1. En GitHub, abre el repositorio y pulsa **Add file > Upload files**. Arrastra `index.html`, `styles.css`, `game.js`, `README.md` y la carpeta `assets` completa, y pulsa **Commit changes**.
2. En vercel.com/new, pulsa **Import** junto al repositorio.
3. En Framework Preset elige **Other**, deja Root Directory en `./` y los comandos de build vacíos.
4. Pulsa **Deploy**. Cada commit nuevo en GitHub se publica solo.
