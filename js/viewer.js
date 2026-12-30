/* Visor: ejecuta cada pieza en un iframe aislado del hub. */
window.Amark = window.Amark || {};

Amark.viewer = (() => {
  const $ = (id) => document.getElementById(id);
  const root = $('viewer'), stage = $('stage'), notes = $('notes');

  // Permisos base. Ver README: con allow-same-origin el sandbox NO es una barrera de seguridad.
  const BASE = ['allow-scripts', 'allow-same-origin', 'allow-forms', 'allow-pointer-lock'];
  // Extras que una pieza puede pedir en "sandboxExtra"
  const EXTRA = ['allow-modals', 'allow-downloads', 'allow-popups'];

  let current = null;
  let onExit = () => {};

  function sandboxFor(piece) {
    const base = piece.isolated ? BASE.filter((p) => p !== 'allow-same-origin') : BASE;
    const extra = (piece.sandboxExtra || []).filter((p) => EXTRA.includes(p));
    return [...base, ...extra].join(' ');
  }

  function message(title, text) {
    const box = document.createElement('div');
    box.className = 'message';
    const h = document.createElement('h3');
    const p = document.createElement('p');
    h.textContent = title;
    p.textContent = text;
    box.append(h, p);
    stage.replaceChildren(box);
  }

  /* Se crea un iframe nuevo en cada carga: así recargar no añade
     entradas al historial y la pieza anterior se detiene del todo. */
  async function run() {
    const piece = current;
    stage.replaceChildren();
    const found = await Amark.catalog.exists(piece.file);
    if (current !== piece) return; // el usuario ya cambió de pieza
    if (!found) {
      message('Falta el archivo de esta pieza', `No existe ${piece.file}. Revisa el nombre (distingue mayúsculas) y que esté subido.`);
      return;
    }
    const frame = document.createElement('iframe');
    frame.title = piece.title;
    frame.setAttribute('sandbox', sandboxFor(piece));
    frame.setAttribute('allow', 'fullscreen');
    frame.addEventListener('load', () => {
      frame.focus();
      // Esc también cuando el foco está dentro de la pieza (solo mismo origen).
      // Una pieza que quiera usar Esc solo tiene que llamar a preventDefault().
      try {
        frame.contentWindow.addEventListener('keydown', (e) => {
          if (e.key === 'Escape' && !e.defaultPrevented) onExit();
        });
      } catch { /* origen opaco (isolated o file://): queda el botón Volver */ }
    });
    frame.src = piece.file;
    stage.replaceChildren(frame);
  }

  function setNotes(open) {
    notes.hidden = !open;
    $('v-notes').setAttribute('aria-expanded', String(open));
  }

  function syncFav() {
    $('v-fav').setAttribute('aria-pressed', String(Amark.store.isFav(current.id)));
  }

  function open(piece) {
    current = piece;
    Amark.store.touch(piece.id);
    $('viewer-title').textContent = piece.title;
    $('n-controls').textContent = piece.controlsHint || 'Esta pieza no tiene controles anotados.';
    $('n-desc').textContent = piece.description;
    $('n-meta').textContent = [piece.addedAt && `Añadida el ${piece.addedAt}`, piece.tags.join(', '), piece.file].filter(Boolean).join('\n');
    // Abrir en pestaña se salta el sandbox: se oculta en piezas aisladas
    $('v-tab').hidden = !!piece.isolated;
    $('v-tab').href = piece.file;
    syncFav();
    setNotes(false);
    root.hidden = false;
    document.body.classList.add('viewing');
    $('hub').inert = true;
    document.title = `${piece.title} · Amark`;
    $('viewer-title').focus();
    run();
  }

  function close() {
    if (!current) return;
    current = null;
    if (document.fullscreenElement) document.exitFullscreen();
    stage.replaceChildren(); // detiene audio, animaciones, etc.
    root.hidden = true;
    document.body.classList.remove('viewing');
    $('hub').inert = false;
    document.title = 'Amark · archivo interactivo';
  }

  function init(exit) {
    onExit = exit;
    $('v-back').addEventListener('click', () => onExit());
    $('v-reload').addEventListener('click', run);
    $('v-notes').addEventListener('click', () => setNotes(notes.hidden));
    $('v-fav').addEventListener('click', () => { Amark.store.toggleFav(current.id); syncFav(); });
    if (!stage.requestFullscreen) $('v-full').hidden = true; // p. ej. Safari en iPhone
    else $('v-full').addEventListener('click', () => stage.requestFullscreen().catch(() => {}));
  }

  return { init, open, close, get isOpen() { return !!current; } };
})();
