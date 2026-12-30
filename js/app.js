/* Hub: filtros, búsqueda, rejilla y rutas (#/p/id). */
(async () => {
  const { catalog, covers, store, viewer } = window.Amark;
  const $ = (id) => document.getElementById(id);
  const el = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };
  // Búsqueda sin distinguir mayúsculas ni tildes
  const fold = (s) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

  const state = { query: '', view: 'todas', tags: new Set() };
  const { items, errors, source } = await catalog.load();

  /* ---------- Avisos ---------- */
  const notice = $('notice');
  if (source === 'fallback') {
    notice.hidden = false;
    notice.append(
      location.protocol === 'file:' ? 'Abierto desde un archivo: ' : 'No se pudo leer data/catalog.json: ',
      'estás viendo la copia embebida, que puede estar desactualizada. Levanta un servidor con ',
      el('code', { textContent: 'python3 -m http.server 8000' }),
      ' y abre http://localhost:8000',
    );
  }
  if (errors.length) {
    notice.hidden = false;
    notice.append(el('div', { textContent: `Piezas omitidas en el catálogo. ${errors.join(' · ')}` }));
  }

  /* ---------- Filtros ---------- */
  function chip(label, pressed, onClick, cat) {
    const b = el('button', { type: 'button', className: 'chip', textContent: label });
    if (cat) b.dataset.cat = cat;
    b.setAttribute('aria-pressed', String(pressed()));
    b.addEventListener('click', () => { onClick(); render(); });
    b.sync = () => b.setAttribute('aria-pressed', String(pressed()));
    return b;
  }

  const views = [['todas', 'Todas'], ...Object.entries(catalog.CATEGORIES), ['favoritas', 'Favoritas'], ['recientes', 'Recientes']];
  $('categories').append(...views.map(([key, label]) =>
    chip(label, () => state.view === key, () => { state.view = key; }, key in catalog.CATEGORIES ? key : null)));

  const allTags = [...new Set(items.flatMap((p) => p.tags))].sort((a, b) => a.localeCompare(b, 'es'));
  $('tags').append(...allTags.map((t) =>
    chip(t, () => state.tags.has(t), () => { state.tags.has(t) ? state.tags.delete(t) : state.tags.add(t); })));
  document.querySelector('.tag-filter').hidden = !allTags.length;

  /* ---------- Tarjetas (se crean una vez y luego se reordenan) ---------- */
  const STAR = $('v-fav').innerHTML; // icono estático propio, no datos externos

  function buildCard(piece) {
    const fav = el('button', { type: 'button', className: 'fav', innerHTML: STAR });
    fav.setAttribute('aria-label', `Favorita: ${piece.title}`);
    fav.addEventListener('click', () => { store.toggleFav(piece.id); render(); });

    const cover = el('div', { className: 'cover' }, covers.create(piece),
      el('span', { className: 'badge', textContent: catalog.CATEGORIES[piece.category] }));
    const link = el('a', { href: `#/p/${encodeURIComponent(piece.id)}`, textContent: piece.title });
    const recent = el('span', { className: 'recent', textContent: 'Reciente' });
    const warn = el('p', { className: 'warn', textContent: `Falta ${piece.file}`, hidden: true });
    const meta = el('p', { className: 'meta-line' }, ...piece.tags.slice(0, 3).map((t) => el('span', { textContent: `#${t}` })), recent);

    const card = el('li', { className: 'card' }, cover, fav, el('h2', {}, link), el('p', { textContent: piece.description }), meta, warn);
    card.dataset.cat = piece.category;
    return { piece, card, fav, recent, warn, haystack: fold([piece.title, piece.description, ...piece.tags].join(' ')) };
  }
  const cards = items.map(buildCard);

  function matches({ piece, haystack }) {
    const { view, tags, query } = state;
    if (view === 'favoritas' && !store.isFav(piece.id)) return false;
    if (view === 'recientes' && !store.openedAt(piece.id)) return false;
    if (view in catalog.CATEGORIES && piece.category !== view) return false;
    if (![...tags].every((t) => piece.tags.includes(t))) return false;
    return fold(query).split(/\s+/).every((word) => haystack.includes(word));
  }

  function render() {
    const visible = cards.filter(matches).sort(
      state.view === 'recientes'
        ? (a, b) => store.openedAt(b.piece.id) - store.openedAt(a.piece.id)
        : (a, b) => !!b.piece.featured - !!a.piece.featured || b.piece.addedAt.localeCompare(a.piece.addedAt));

    const unfiltered = state.view === 'todas' && !state.query && !state.tags.size;
    visible.forEach((c, i) => {
      c.card.classList.toggle('hero', unfiltered && i === 0 && !!c.piece.featured);
      c.card.classList.toggle('missing', c.piece.missing);
      c.warn.hidden = !c.piece.missing;
      c.fav.setAttribute('aria-pressed', String(store.isFav(c.piece.id)));
      c.recent.hidden = !store.openedAt(c.piece.id);
    });
    // Conserva el foco si la tarjeta sigue visible
    const focused = document.activeElement;
    $('grid').replaceChildren(...visible.map((c) => c.card));
    if (focused?.isConnected) focused.focus({ preventScroll: true });

    document.querySelectorAll('.chip').forEach((b) => b.sync());
    $('tag-count').textContent = state.tags.size ? `(${state.tags.size})` : '';
    const total = `${items.length} ${items.length === 1 ? 'pieza' : 'piezas'}`;
    $('count').textContent = visible.length === items.length ? total : `${visible.length} de ${total}`;

    $('empty').hidden = visible.length > 0;
    if (!visible.length) {
      const [title, text] =
        !items.length ? ['El archivo está vacío', 'Añade un HTML en apps/ y su ficha en data/catalog.json.'] :
        state.view === 'favoritas' && !state.query ? ['Aún no hay favoritas', 'Marca la estrella de una pieza para tenerla aquí.'] :
        state.view === 'recientes' && !state.query ? ['Nada abierto todavía', 'Las piezas que ejecutes aparecerán aquí.'] :
        ['Ninguna pieza coincide', 'Prueba otra palabra o quita algún filtro.'];
      $('empty-title').textContent = title;
      $('empty-text').textContent = text;
      $('empty-reset').hidden = !items.length;
    }
  }

  /* ---------- Buscador y atajos ---------- */
  const search = $('search');
  search.addEventListener('input', () => { state.query = search.value.trim(); render(); });
  $('empty-reset').addEventListener('click', () => {
    Object.assign(state, { query: '', view: 'todas' });
    state.tags.clear();
    search.value = '';
    render();
  });

  document.addEventListener('keydown', (e) => {
    if (viewer.isOpen) {
      if (e.key === 'Escape' && !document.fullscreenElement) exit();
      return;
    }
    if (e.key === '/' && !e.ctrlKey && !e.metaKey && !/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) {
      e.preventDefault();
      search.focus();
    } else if (e.key === 'Escape' && document.activeElement === search) {
      search.value = state.query = '';
      search.blur();
      render();
    }
  });

  /* ---------- Rutas: el botón Atrás del navegador cierra el visor ---------- */
  let openedHere = false; // ¿llegamos al visor desde el propio hub?
  let lastFocus = null;

  function exit() {
    if (openedHere) history.back();
    else { history.replaceState(null, '', location.pathname + location.search); route(); }
  }

  function route() {
    const id = location.hash.match(/^#\/p\/(.+)$/)?.[1];
    const found = id && cards.find((c) => encodeURIComponent(c.piece.id) === id);
    if (found) {
      viewer.open(found.piece);
    } else if (viewer.isOpen) {
      viewer.close();
      openedHere = false;
      render(); // actualiza "Reciente" y favoritas
      lastFocus?.focus();
    }
  }

  viewer.init(exit);
  $('grid').addEventListener('click', (e) => {
    const link = e.target.closest('h2 a');
    if (link) { openedHere = true; lastFocus = link; }
  });
  window.addEventListener('hashchange', route);

  render();
  route(); // enlace directo a una pieza

  // Marca en segundo plano las piezas cuyo archivo no existe
  await Promise.all(items.map(async (p) => { p.missing = !(await catalog.exists(p.file)); }));
  if (items.some((p) => p.missing)) render();
})();
