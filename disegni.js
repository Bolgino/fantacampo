// Tutti i disegni dell'app, in SVG. Nessun emblema ufficiale: solo tende, guidoni, fazzolettoni e toppe.
export const COLORI = [['#c8321f', '#f5c12e'], ['#1f5fae', '#ffffff'], ['#1c7a45', '#f5c12e'], ['#6b3fa0', '#f08a24'], ['#f08a24', '#12331f'], ['#12331f', '#e9503a'], ['#f5c12e', '#1f5fae'], ['#8b1e3f', '#9fd3ee'], ['#2b9fa8', '#8b1e3f'], ['#ffffff', '#1c7a45']];
const hex = (c, d) => /^#[0-9a-f]{6}$/i.test(c || '') ? c : d;
// Colori scelti dal capo, altrimenti assegnati in ordine
export function coloriDi(c, capi) {
  const i = Math.max(0, capi.map(x => x.id).sort().indexOf(c.id)), d = COLORI[i % COLORI.length];
  return [hex(c.col1, d[0]), hex(c.col2, d[1])];
}
const INK = '#12331f';
export const fazzolettone = ([a, b], l = 44) => `<svg class="fazz" width="${l}" height="${l}" viewBox="0 0 48 48" aria-hidden="true"><g stroke="${INK}" stroke-width="2" stroke-linejoin="round"><path d="M20 29 12 45 20 42 25 31Z" fill="${a}"/><path d="M28 29 36 45 28 42 23 31Z" fill="${a}"/><path d="M4 9C14 3 34 3 44 9L28 29H20Z" fill="${b}"/><path d="M11 10.500C18 7 30 7 37 10.500L26.500 24H21.500Z" fill="${a}"/><path d="M15 11.500C20 14 28 14 33 11.500 29 18 19 18 15 11.500Z" fill="${INK}" stroke="none" opacity=".3"/><rect x="18" y="24" width="12" height="7" rx="3.500" fill="#a5672f"/></g></svg>`;
export const guidone = (i, l = 22) => { const [a, b] = COLORI[i % COLORI.length]; return `<svg class="guid" width="${l}" height="${l}" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 2V23" stroke="${INK}" stroke-width="2.500" stroke-linecap="round"/><path d="M5 3 22 9 5 15Z" fill="${a}" stroke="${INK}" stroke-width="1.500" stroke-linejoin="round"/><circle cx="9.500" cy="9" r="2.200" fill="${b}"/></svg>`; };

const pino = (x, y, s, c) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-60 14-38H8L20-18H10L24 4H4V14H-4V4H-24L-10-18H-20L-8-38H-14Z" fill="${c}"/>`;
const tenda = (x, y, s, a, b) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-34 34 0H-34Z" fill="${a}"/><path d="M0-34 34 0H12Z" fill="${b}"/><path d="M0-34 11 0H-11Z" fill="#12331f"/><path d="M0-34-3-41M0-34 3-41" stroke="#5b3a1c" stroke-width="2.500"/><path d="M-34 0-42 4M34 0 42 4" stroke="#f3ead2" stroke-width="1.500"/></g>`;
const fuoco = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="fiamma"><path d="M0-34C14-20 17-12 12-2 8 5-8 5-12-2-17-11-6-16-7-25-2-22 0-28 0-34Z" fill="#e9503a"/><path d="M1-20C8-12 8-6 5-1 2 3-5 3-7-1-9-7 0-11 1-20Z" fill="#f5c12e"/></g><path d="M-17 6 15-3M17 6-15-3" stroke="#5b3a1c" stroke-width="6" stroke-linecap="round"/></g>`;

// Il campo: ogni squadra ha il suo pennone e il guidone sale con i punti.
export function scena(sq, notte, tende = true) {
  const W = 400, H = 250, t = sq.map(s => s.tot), mn = Math.min(...t, 0), mx = Math.max(...t, 1);
  const c = notte ? { m1: '#1d4a4f', m2: '#17403a', p: '#0e2a20', f: '#0b2218', palo: '#b98a55' } : { m1: '#7fb79a', m2: '#4f9a63', p: '#2c6b40', f: '#1c5631', palo: '#6b4423' };
  const pali = sq.map((s, i) => {
    const x = W * (i + .5) / sq.length, base = 226 + (i % 2) * 8, cima = 34, l = Math.min(62, W / sq.length * .72), y = base - 62 - (base - 62 - cima - 8) * (s.tot - mn) / (mx - mn || 1);
    const px = x - l * .42, [a, b] = s.col;
    return `<g><path d="M${px} ${base}V${cima}" stroke="${c.palo}" stroke-width="4" stroke-linecap="round"/><circle cx="${px}" cy="${cima}" r="4" fill="#f5c12e"/><g class="sale"><path d="M${px + 2} ${y} ${px + l} ${y + 17} ${px + 2} ${y + 34}Z" fill="${a}" stroke="#12331f" stroke-width="1.500" stroke-linejoin="round"/><path d="M${px + 2} ${y} ${px + 2 + l * .3} ${y + 5.500}V${y + 28.500}L${px + 2} ${y + 34}Z" fill="${b}" stroke="#12331f" stroke-width="1.500" stroke-linejoin="round"/></g></g>`;
  }).join('');
  return `<svg class="scena" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  ${notte ? `<circle cx="338" cy="42" r="17" fill="#f3ead2"/><circle cx="331" cy="37" r="15" fill="var(--cielo)"/>${[[40, 30], [92, 62], [150, 22], [206, 50], [262, 26], [300, 78], [380, 92], [18, 88], [122, 96]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${1 + i % 3 * .5}" fill="#f3ead2"/>`).join('')}` : `<circle cx="344" cy="46" r="21" fill="#f5c12e"/><path d="M30 58h52a11 11 0 0 0-9-18 17 17 0 0 0-31-3 12 12 0 0 0-12 21Z" fill="#fff"/><path d="M214 36h40a9 9 0 0 0-7-14 13 13 0 0 0-24-2 9 9 0 0 0-9 16Z" fill="#fff" opacity=".85"/>`}
  <path d="M0 150 62 96 110 132 176 78 244 140 300 102 400 158V250H0Z" fill="${c.m1}"/><path d="M0 178C70 146 120 172 190 160S320 146 400 172V250H0Z" fill="${c.m2}"/>
  ${[[14, 196, .8], [44, 190, .58], [372, 188, .85], [342, 184, .55], [394, 198, .7]].map(a => pino(...a, c.p)).join('')}
  <path d="M0 208C90 190 170 206 250 200S360 196 400 206V250H0Z" fill="${c.f}"/>
  ${tende ? tenda(96, 222, .95, '#f3ead2', '#d8c79f') + tenda(292, 226, 1.150, '#f08a24', '#c8641a') + tenda(168, 214, .62, '#9fd3ee', '#5f9fc4') + fuoco(206, 236, .85) : ''}${pali}${!tende && notte ? fuoco(200, 238, .8) : ''}</svg>`;
}

const I = {
  prima: '<path d="M6 3V22M7 4 20 9 7 14"/>', segna: '<path d="M4 20 5 15 16 4 20 8 9 19ZM14 6 18 10"/>', squadre: '<path d="M2 6C8 3 16 3 22 6L14 15H10ZM10 15 7 21M14 15 17 21"/>',
  diario: '<path d="M5 3H19V21H5ZM9 3V21M12 8H16M12 12H16"/>', lobby: '<path d="M12 4 22 20H2ZM12 11 16 20M12 11 8 20M12 4 10.500 1.500M12 4 13.500 1.500"/>',
  ragazzi: '<path d="M2 16C6 19 18 19 22 16 20 14 17 14 17 14L15 7 12 9 9 7 7 14C7 14 4 14 2 16ZM7 14C10 15.500 14 15.500 17 14"/>', regole: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.500" stroke-dasharray="2 2"/>',
  mercato: '<path d="M6 9H18V21H6ZM6 9C6 5 18 5 18 9M10 6V3H14V6M9 14H15V21"/>',
};
export const icona = k => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k] || ''}</svg>`;
