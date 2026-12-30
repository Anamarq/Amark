/* Carga, validación y comprobación del catálogo. */
window.Amark = window.Amark || {};

Amark.catalog = (() => {
  const CATEGORIES = {
    juego: 'Juego',
    simulacion: 'Simulación',
    utilidad: 'Utilidad',
    experimento: 'Experimento',
  };

  // Solo rutas locales dentro de apps/: nada de URLs externas, "javascript:" ni "../"
  const SAFE_FILE = /^apps\/(?!.*\.\.)[\w\-./]+\.html$/i;

  function normalize(raw) {
    const list = Array.isArray(raw) ? raw : raw?.items;
    if (!Array.isArray(list)) throw new Error('catalog.json debe ser una lista de piezas');

    const seen = new Set();
    const items = [];
    const errors = [];

    for (const p of list) {
      const problem =
        !p?.id ? 'falta "id"' :
        seen.has(p.id) ? '"id" repetido' :
        !p.title ? 'falta "title"' :
        !Object.hasOwn(CATEGORIES, p.category) ? '"category" no válida' :
        !SAFE_FILE.test(p.file || '') ? '"file" debe ser apps/nombre.html (sin espacios ni tildes)' : null;

      if (problem) { errors.push(`${p?.id || p?.title || '(sin id)'}: ${problem}`); continue; }
      seen.add(p.id);
      items.push({
        ...p,
        description: p.description || '',
        tags: Array.isArray(p.tags) ? p.tags.map(String) : [],
        addedAt: p.addedAt || '',
        missing: false,
      });
    }
    return { items, errors };
  }

  async function load() {
    try {
      const res = await fetch('data/catalog.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return { ...normalize(await res.json()), source: 'json' };
    } catch (error) {
      // file:// bloquea fetch: usamos la copia embebida
      const fallback = window.AMARK_FALLBACK || [];
      return { ...normalize(fallback), source: 'fallback', reason: error.message };
    }
  }

  /** ¿Existe el archivo? Solo se puede saber sirviendo por HTTP. */
  async function exists(file) {
    if (location.protocol === 'file:') return true;
    try {
      const res = await fetch(file, { method: 'HEAD', cache: 'no-cache' });
      return res.status !== 404;
    } catch { return true; } // sin red no afirmamos que falte
  }

  return { CATEGORIES, load, exists };
})();
