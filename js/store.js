/* Favoritas y recientes en localStorage. Si no está disponible
   (modo privado, file:// en algunos navegadores) funciona en memoria. */
window.Amark = window.Amark || {};

Amark.store = (() => {
  const KEY = 'amark:v1';
  const data = { favs: [], recent: {} }; // recent: { id: timestamp }

  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(saved?.favs)) data.favs = saved.favs;
    if (saved?.recent && typeof saved.recent === 'object') data.recent = saved.recent;
  } catch { /* datos corruptos o almacenamiento bloqueado */ }

  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* sin persistencia */ }
  };

  return {
    isFav: (id) => data.favs.includes(id),
    toggleFav(id) {
      data.favs = data.favs.includes(id) ? data.favs.filter((f) => f !== id) : [...data.favs, id];
      save();
    },
    openedAt: (id) => data.recent[id] || 0,
    touch(id) {
      data.recent[id] = Date.now();
      // Solo se conservan las 8 últimas
      data.recent = Object.fromEntries(Object.entries(data.recent).sort((a, b) => b[1] - a[1]).slice(0, 8));
      save();
    },
  };
})();
