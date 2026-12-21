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
export function scena(sq, notte, tende = true, largo = false) {
  const W = largo ? 1000 : 400, H = 250, ox = W - 400, da = largo ? 480 : 0, campo = W - da - (largo ? 40 : 0), sx = v => v * W / 400, t = sq.map(s => s.tot), mn = Math.min(...t, 0), mx = Math.max(...t, 1);
  const c = notte ? { m1: '#1d4a4f', m2: '#17403a', p: '#0e2a20', f: '#0b2218', palo: '#b98a55' } : { m1: '#7fb79a', m2: '#4f9a63', p: '#2c6b40', f: '#1c5631', palo: '#6b4423' };
  const pali = sq.map((s, i) => {
    const x = da + campo * (i + .5) / sq.length, base = 226 + (i % 2) * 8, cima = 34, l = Math.min(62, campo / sq.length * .72), y = base - 62 - (base - 62 - cima - 8) * (s.tot - mn) / (mx - mn || 1);
    const px = x - l * .42, [a, b] = s.col;
    return `<g><path d="M${px} ${base}V${cima}" stroke="${c.palo}" stroke-width="4" stroke-linecap="round"/><circle cx="${px}" cy="${cima}" r="4" fill="#f5c12e"/><g class="sale"><path d="M${px + 2} ${y} ${px + l} ${y + 17} ${px + 2} ${y + 34}Z" fill="${a}" stroke="#12331f" stroke-width="1.500" stroke-linejoin="round"/><path d="M${px + 2} ${y} ${px + 2 + l * .3} ${y + 5.500}V${y + 28.500}L${px + 2} ${y + 34}Z" fill="${b}" stroke="#12331f" stroke-width="1.500" stroke-linejoin="round"/></g></g>`;
  }).join('');
  return `<svg class="scena" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  ${notte ? `<circle cx="${ox + 338}" cy="42" r="17" fill="#f3ead2"/><circle cx="${ox + 331}" cy="37" r="15" fill="var(--cielo)"/>${[[40, 30], [92, 62], [150, 22], [206, 50], [262, 26], [300, 78], [380, 92], [18, 88], [122, 96]].map(([x, y], i) => `<circle cx="${sx(x)}" cy="${y}" r="${1 + i % 3 * .5}" fill="#f3ead2"/>`).join('')}` : `<circle cx="${ox + 344}" cy="46" r="21" fill="#f5c12e"/><path transform="translate(${largo ? 430 : 0})" d="M30 58h52a11 11 0 0 0-9-18 17 17 0 0 0-31-3 12 12 0 0 0-12 21Z" fill="#fff"/><path transform="translate(${largo ? 470 : 0})" d="M214 36h40a9 9 0 0 0-7-14 13 13 0 0 0-24-2 9 9 0 0 0-9 16Z" fill="#fff" opacity=".85"/>`}
  <g transform="scale(${W / 400} 1)"><path d="M0 150 62 96 110 132 176 78 244 140 300 102 400 158V250H0Z" fill="${c.m1}"/><path d="M0 178C70 146 120 172 190 160S320 146 400 172V250H0Z" fill="${c.m2}"/></g>
  ${[[14, 196, .8], [44, 190, .58], [ox + 372, 188, .85], [ox + 342, 184, .55], [ox + 394, 198, .7], ...(largo ? [[78, 196, .72], [130, 188, .5], [446, 190, .55], [478, 194, .7]] : [])].map(a => pino(...a, c.p)).join('')}
  <path transform="scale(${W / 400} 1)" d="M0 208C90 190 170 206 250 200S360 196 400 206V250H0Z" fill="${c.f}"/>
  ${tende ? tenda(ox + 96 - (largo ? 90 : 0), 222, .95, '#f3ead2', '#d8c79f') + tenda(ox + 292, 226, 1.150, '#f08a24', '#c8641a') + tenda(ox + 168, 214, .62, '#9fd3ee', '#5f9fc4') + fuoco(ox + 206 - (largo ? 30 : 0), 236, .85) : ''}${pali}${!tende && notte ? fuoco(da + campo / 2, 238, .8) : ''}</svg>`;
}

const I = {
  prima: '<path d="M6 3V22M7 4 20 9 7 14"/>', segna: '<path d="M4 20 5 15 16 4 20 8 9 19ZM14 6 18 10"/>', squadre: '<path d="M2 6C8 3 16 3 22 6L14 15H10ZM10 15 7 21M14 15 17 21"/>',
  diario: '<path d="M5 3H19V21H5ZM9 3V21M12 8H16M12 12H16"/>', lobby: '<path d="M12 4 22 20H2ZM12 11 16 20M12 11 8 20M12 4 10.500 1.500M12 4 13.500 1.500"/>',
  ragazzi: '<path d="M2 16C6 19 18 19 22 16 20 14 17 14 17 14L15 7 12 9 9 7 7 14C7 14 4 14 2 16ZM7 14C10 15.500 14 15.500 17 14"/>', regole: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.500" stroke-dasharray="2 2"/>',
  scarica: '<path d="M12 3V15M7 10 12 15 17 10M4 20H20"/>',
  mercato: '<path d="M6 9H18V21H6ZM6 9C6 5 18 5 18 9M10 6V3H14V6M9 14H15V21"/>',
};
export const icona = k => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k] || ''}</svg>`;

// Il logo: una toppa ricamata, con corda, tenda e guidone.
const corda = Array.from({ length: 48 }, (_, i) => `<path transform="rotate(${i * 7.5} 100 100)" d="M96 3.500C101 4 104 9 103.500 14" />`).join('');
export function logo(l, nome = false) {
  return `<svg class="logo" width="${l}" height="${l}" viewBox="0 0 200 200" aria-hidden="true"><defs><clipPath id="tl${l}"><circle cx="100" cy="100" r="${nome ? 62 : 84}"/></clipPath><path id="tc${l}" d="M100 100m-66.500 0a66.500 66.500 0 0 1 133 0"/></defs>
  <circle cx="100" cy="100" r="98" fill="#12331f"/><circle cx="100" cy="100" r="91" fill="none" stroke="#e0b878" stroke-width="10"/><g stroke="#7a4b20" stroke-width="2.200" fill="none" stroke-linecap="round">${corda}</g>
  <circle cx="100" cy="100" r="85.500" fill="#c23a1c" stroke="#12331f" stroke-width="2"/>
  ${nome ? `<circle cx="100" cy="100" r="83" fill="none" stroke="#fff" stroke-width="1.600" stroke-dasharray="5 4" opacity=".75"/><text fill="#fff" font-family="Londrina,sans-serif" font-weight="900" font-size="20" letter-spacing="2.500" text-anchor="middle"><textPath href="#tc${l}" startOffset="50%">FANTACAMPO</textPath></text><path d="M100 160.500l2.700 5.500 6 .9-4.400 4.200 1 6-5.300-2.800-5.300 2.800 1-6-4.400-4.200 6-.9ZM66 153l2 4 4.500.7-3.300 3.100.8 4.500-4-2.100-4 2.100.8-4.500-3.300-3.100 4.500-.7ZM134 153l2 4 4.500.7-3.300 3.100.8 4.500-4-2.100-4 2.100.8-4.500-3.300-3.100 4.500-.7Z" fill="#f5c12e"/>` : ''}
  <g clip-path="url(#tl${l})"><g transform="${nome ? 'translate(26 26) scale(.74)' : ''}"><rect width="200" height="200" fill="#9fd3ee"/><circle cx="146" cy="66" r="15" fill="#f5c12e"/><path d="M0 130 44 84 78 116 128 74 200 138V200H0Z" fill="#4f9a63"/>${pino(40, 142, 1, '#1c5631')}${pino(164, 142, 1, '#1c5631')}${pino(62, 136, .7, '#2c6b40')}<path d="M0 140C60 130 140 130 200 140V200H0Z" fill="#1c5631"/>
  <path d="M100 74V34" stroke="#5b3a1c" stroke-width="5" stroke-linecap="round"/><path d="M102 34 140 45 102 57Z" fill="#f5c12e" stroke="#12331f" stroke-width="3" stroke-linejoin="round"/>
  <g stroke="#12331f" stroke-width="4" stroke-linejoin="round"><path d="M100 72 154 154H46Z" fill="#f08a24"/><path d="M100 72 120 154H80Z" fill="#12331f"/><path d="M100 72 80 154 70 154Z" fill="#f3ead2"/><path d="M100 72 120 154 130 154Z" fill="#f3ead2"/></g></g></g>
  <circle cx="100" cy="100" r="${nome ? 62 : 84}" fill="none" stroke="#12331f" stroke-width="3"/></svg>`;
}
