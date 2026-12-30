/* Portadas procedurales: SVG determinista a partir del id,
   con un motivo distinto por categoría. */
window.Amark = window.Amark || {};

Amark.covers = (() => {
  const NS = 'http://www.w3.org/2000/svg';
  const W = 320, H = 200;

  // Hash FNV-1a + generador mulberry32: mismo id, misma portada
  function random(seed) {
    let a = 2166136261;
    for (const c of seed) a = Math.imul(a ^ c.charCodeAt(0), 16777619);
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function add(parent, tag, attrs) {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    parent.append(node);
    return node;
  }

  const motifs = {
    // Muro de bloques y una bola
    juego(svg, r) {
      for (let y = 0; y < 5; y++) for (let x = 0; x < 9; x++) {
        if (r() < 0.3) continue;
        add(svg, 'rect', { x: 12 + x * 33.5, y: 14 + y * 18, width: 29, height: 13, rx: 2, fill: 'var(--cat)', opacity: (0.25 + r() * 0.75).toFixed(2) });
      }
      const bx = 60 + r() * 200;
      add(svg, 'path', { d: `M${bx - 70} 178 L${bx} 135 L${bx + 40} 112`, fill: 'none', stroke: 'var(--paper)', 'stroke-dasharray': '2 6' });
      add(svg, 'circle', { cx: bx, cy: 135, r: 7, fill: 'var(--paper)' });
      add(svg, 'rect', { x: bx - 100, y: 178, width: 60, height: 8, rx: 4, fill: 'var(--paper)' });
    },
    // Órbitas con partículas
    simulacion(svg, r) {
      const cx = 100 + r() * 120, cy = 80 + r() * 40, tilt = r() * 50 - 25;
      for (let i = 1; i <= 6; i++) {
        const rx = i * 27, ry = i * 14;
        add(svg, 'ellipse', { cx, cy, rx, ry, fill: 'none', stroke: 'var(--cat)', opacity: 0.3, transform: `rotate(${tilt} ${cx} ${cy})` });
        for (let j = 0; j < 4; j++) {
          const a = r() * Math.PI * 2;
          add(svg, 'circle', { cx: cx + Math.cos(a) * rx, cy: cy + Math.sin(a) * ry, r: 1.5 + r() * 3.5, fill: 'var(--cat)', transform: `rotate(${tilt} ${cx} ${cy})` });
        }
      }
      add(svg, 'circle', { cx, cy, r: 9, fill: 'var(--paper)' });
    },
    // Reglas y deslizadores
    utilidad(svg, r) {
      for (let i = 0; i < 5; i++) {
        const y = 34 + i * 33, v = 40 + r() * 220;
        for (let x = 30; x <= 290; x += 10) add(svg, 'line', { x1: x, x2: x, y1: y + 7, y2: y + (x % 50 === 30 ? 15 : 11), stroke: 'var(--line)' });
        add(svg, 'line', { x1: 30, x2: v, y1: y, y2: y, stroke: 'var(--cat)', 'stroke-width': 4 });
        add(svg, 'rect', { x: v - 4, y: y - 9, width: 8, height: 18, rx: 2, fill: 'var(--paper)' });
      }
    },
    // Interferencia de ondas
    experimento(svg, r) {
      for (let s = 0; s < 2; s++) {
        const cx = 60 + s * 120 + r() * 80, cy = 40 + r() * 120;
        for (let i = 1; i < 14; i++) add(svg, 'circle', { cx, cy, r: i * 13, fill: 'none', stroke: 'var(--cat)', 'stroke-width': 1.5, opacity: (1 - i / 15).toFixed(2) });
        add(svg, 'circle', { cx, cy, r: 4, fill: 'var(--paper)' });
      }
    },
  };

  function procedural(piece) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('preserveAspectRatio', piece.category === 'juego' ? 'xMidYMax slice' : 'xMidYMid slice');
    svg.setAttribute('aria-hidden', 'true');
    motifs[piece.category](svg, random(piece.id));
    return svg;
  }

  /** Imagen propia si el catálogo define "cover"; si falla, la procedural. */
  function create(piece) {
    if (!piece.cover) return procedural(piece);
    const img = new Image();
    img.alt = '';
    img.loading = 'lazy';
    img.onerror = () => img.replaceWith(procedural(piece));
    img.src = piece.cover;
    return img;
  }

  return { create };
})();
