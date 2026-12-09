# Programaciones didácticas MARIANCR

Web estática (HTML + JS, sin compilación) para gestionar las programaciones de BioGeo 1.º ESO, FyQ 2.º y 4.º ESO, FyQ 1.º Bach y Química 2.º Bach.

- `datos.json`: competencias, criterios, saberes y su relación según la normativa (Orden de 30 de mayo de 2023, BOJA n.º 104) + temas de partida sacados de los Excel.
- `nube.js`: guardado en Firebase «recursos-para-clases», nodo `programaciones/{uid}/{materia}` = `{json, t}`. Reglas en `firebase-reglas-programaciones.json` (añadir al archivo único de reglas).
- Sin entrar con Google, guarda solo en el navegador (localStorage `prog-borrador-v4-…`).
- `herramientas/normativa/`: extracción de la normativa desde los PDF del BOJA (fix.py corrige las fuentes mal codificadas; build.py → normativa.json; merge.py → datos.json).
- `herramientas/importar/`: lector de los Excel antiguos.
- Prueba local con el emulador de Firebase: abrir con `?emu`.
