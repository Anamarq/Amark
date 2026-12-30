# Amark

Archivo estático de piezas HTML independientes. Sin build ni dependencias.

```bash
python3 -m http.server 8000     # http://localhost:8000
```
GitHub Pages: publica la raíz de la rama. Vercel: importa el repo sin framework ni comando de build.

## Árbol

```
amark/
├── .nojekyll
├── README.md
├── index.html
├── apps/
│   ├── _plantilla.html
│   ├── enjambre.html
│   └── rebote.html
├── assets/fonts/          # 3 .woff2 (latin) y sus licencias OFL
├── css/amark.css
├── data/catalog.json
├── js/
│   ├── app.js             # filtros, rejilla, rutas, atajos
│   ├── catalog.js         # carga y validación
│   ├── catalog-fallback.js  # generado
│   ├── covers.js          # portadas procedurales
│   ├── store.js           # favoritas y recientes
│   └── viewer.js          # iframe y sandbox
└── tools/sync.mjs
```

## Cómo añadir un nuevo HTML a Amark

1. **Copia el archivo** a `apps/` (nombre sin espacios ni tildes, p. ej. `apps/pendulo.html`).
2. **Añade su ficha** a `data/catalog.json` (ojo a la coma entre fichas):
   ```json
   {
     "id": "pendulo",
     "title": "Péndulo doble",
     "description": "Caos con dos barras.",
     "category": "simulacion",
     "file": "apps/pendulo.html",
     "tags": ["física", "caos"],
     "featured": false,
     "addedAt": "2027-01-10",
     "controlsHint": "Arrastra una masa para recolocarla."
   }
   ```
3. **Comprueba y sube:** `node tools/sync.mjs`, y luego commit y push. El script (opcional, requiere Node) valida el catálogo y actualiza la copia para `file://`.

### Campos opcionales
| Campo | Efecto |
|---|---|
| `cover` | Imagen de portada (`"assets/covers/pendulo.webp"`). Sin ella se genera un SVG. |
| `isolated` | `true` quita `allow-same-origin`. |
| `sandboxExtra` | Lista con `allow-modals` (alert/confirm), `allow-downloads` o `allow-popups`. |

`category`: `juego`, `simulacion`, `utilidad` o `experimento`. Con `featured: true`, la pieza va primero y en grande.

## Compromisos
- **Sandbox:** `allow-scripts` + `allow-same-origin` en el mismo dominio no protege nada (la pieza puede tocar el hub); aísla estilos y JS por accidente, así que ejecuta solo HTML en el que confíes.
- **`isolated: true`:** protege el hub, pero la pieza pierde `localStorage` y cookies, sus `fetch` a archivos propios pasan a ser cross-origin y `Esc` no funciona con el foco dentro.
- **localStorage compartido:** las piezas no aisladas comparten almacén con Amark; usa claves con prefijo y evita `localStorage.clear()`.
- **file://:** funciona con la copia embebida, pero no detecta archivos que faltan y `Esc` puede no responder dentro de la pieza.
- **Pestaña nueva:** ejecuta la pieza sin sandbox (por eso se oculta en las aisladas).
