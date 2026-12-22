# Audioguia del Santuari de la Mare de Déu de la Salut

Todo el proyecto en una carpeta: la web, la app Android y los audios con voz neuronal catalana.

```
web/      La web para subir al hosting (index.html, sw.js, icons/, audio/)
guions/   El texto que lee la voz en cada parada (un .txt por parada)
tools/    exporta_guions.mjs · genera_audios.py · prepara_app.mjs
app/      La app Android (Capacitor), que usa la misma web
.github/  Automatismos: «Genera els àudios» y «Compila l'APK»
```

## Cómo funcionan los audios
1. Los textos están en `web/index.html` (lista `const S=[…]`).
2. `node tools/exporta_guions.mjs` crea un guion por parada en `guions/`. Pasa a palabras los siglos y
   los números romanos («segle XX» → «segle vint», «Pius XII» → «Pius dotzè») y escribe enteras las
   abreviaturas. Si alguna palabra suena mal, se corrige en el .txt o en la tabla de ese script.
3. `python3 tools/genera_audios.py` lee los guiones y crea `web/audio/<parada>.mp3` e `index.json`
   con la voz catalana **Ona** de Piper (neuronal, de código abierto y gratuita). Solo rehace los que cambian.
   - Voz de hombre: `--veu ca_ES-upc_pau-x_low`
   - Más lento: `--velocitat 1.1`
4. La guía detecta los audios sola: en cada parada aparece «Escolta l'àudio», con un reproductor
   (−10 s / +10 s, barra, velocidad, controles en la pantalla de bloqueo). En la portada aparece
   «Desa els àudios» para escuchar la visita sin cobertura. Si una parada no tiene audio, la lee
   la voz del dispositivo, como hasta ahora.

## La forma más fácil: GitHub lo hace todo
1. Crea un repositorio en GitHub y sube todo el contenido de esta carpeta.
2. Pestaña **Actions** › «Genera els àudios» › **Run workflow** (elige la voz).
   En unos 10 minutos los MP3 quedan guardados en `web/audio` del propio repositorio.
3. Justo después se ejecuta «Compila l'APK», que hace la app con los audios dentro.
   Se descarga desde la misma pestaña Actions.
4. Para la web: descarga el repositorio (Code › Download ZIP) y sube la carpeta `web/` al hosting.

Cada vez que cambies un texto de `web/index.html` y lo subas, los audios de esas paradas se regeneran solos.

## Hacerlo en tu ordenador
Necesitas Python 3, Node 22 y ffmpeg.
```
pip install piper-tts
node tools/exporta_guions.mjs
python3 tools/genera_audios.py
```
La primera vez descarga la voz (unos 60 MB, desde huggingface.co).

## Publicar la web
Sube el contenido de `web/` (con `icons/` y `audio/`) a la carpeta pública del hosting, con https.
Cuando cambies textos, sube en `web/sw.js` la versión (`salut-v1` → `salut-v2`).

## La app Android
```
cd app
npm install
npm run apk
```
`npm run sync` copia la web (con los audios) dentro de la app. Las paradas sin audio usan la voz
en línea de Google del móvil.
