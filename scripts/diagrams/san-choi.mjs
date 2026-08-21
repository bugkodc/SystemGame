// Generate the "Sân chơi" grid as an SVG so the terrain reads at a glance
// instead of being decoded from ASCII.
const CELL = 46;
const GAP = 2;
const LEFT = 62;   // room for "Row 8" labels
const TOP = 30;    // room for the Lane header
const LANES = 10;

// '~' nước · '#' ván trôi · '.' cỏ · '^' cây/đá · '>' xe phải · '<' xe trái
// 'P' người chơi · 'B' tường biên
const ROWS = [
  [8, 'song',  '~~##~~~##~'],
  [7, 'song',  '~##~~##~~~'],
  [6, 'co',    '..........'],
  [5, 'co',    '.^...^..^.'],
  [4, 'duong', '..>....>..'],
  [3, 'duong', '....<.....'],
  [2, 'co',    '....P.....'],
  [1, 'co',    '..........'],
  [0, 'bien',  'BBBBBBBBBB'],
];

const TERRAIN = {
  song:  { fill: '#3b82f6', opacity: 0.22, label: 'Sông' },
  duong: { fill: '#64748b', opacity: 0.26, label: 'Đường' },
  co:    { fill: '#22c55e', opacity: 0.18, label: 'Cỏ' },
  bien:  { fill: '#ef4444', opacity: 0.30, label: 'Tường biên' },
};

const width = LEFT + LANES * (CELL + GAP) + 150;
const height = TOP + ROWS.length * (CELL + GAP) + 34;

const out = [];
out.push(
  `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Lưới sân chơi StudentRush: các hàng sông, đường và cỏ, người chơi ở Row 2 Lane 4, tường biên ở Row 0" style="width:100%;max-width:${width}px;height:auto;color:var(--sl-color-text)">`,
);

const F = 'system-ui,sans-serif';

// Lane header
out.push(`<g fill="currentColor" font-family="${F}" font-size="12" opacity="0.7" text-anchor="middle">`);
out.push(`<text x="${LEFT - 30}" y="${TOP - 10}" text-anchor="end">Lane</text>`);
for (let l = 0; l < LANES; l += 1) {
  out.push(`<text x="${LEFT + l * (CELL + GAP) + CELL / 2}" y="${TOP - 10}">${l}</text>`);
}
out.push('</g>');

ROWS.forEach(([row, terrain, cells], index) => {
  const y = TOP + index * (CELL + GAP);
  const t = TERRAIN[terrain];

  out.push(
    `<text x="${LEFT - 12}" y="${y + CELL / 2 + 4}" fill="currentColor" font-family="${F}" font-size="12" opacity="0.7" text-anchor="end">Row ${row}</text>`,
  );

  for (let l = 0; l < LANES; l += 1) {
    const x = LEFT + l * (CELL + GAP);
    const ch = cells[l];
    out.push(
      `<rect x="${x}" y="${y}" width="${CELL}" height="${CELL}" rx="4" fill="${t.fill}" opacity="${t.opacity}"/>`,
    );
    out.push(
      `<rect x="${x}" y="${y}" width="${CELL}" height="${CELL}" rx="4" fill="none" stroke="currentColor" stroke-width="1" opacity="0.18"/>`,
    );

    const cx = x + CELL / 2;
    const cy = y + CELL / 2;

    if (ch === '#') {
      out.push(`<rect x="${x + 4}" y="${y + 10}" width="${CELL - 8}" height="${CELL - 20}" rx="3" fill="#a16207" opacity="0.75"/>`);
    } else if (ch === '^') {
      out.push(`<path d="M${cx} ${cy - 13} L${cx + 11} ${cy + 11} L${cx - 11} ${cy + 11} Z" fill="#15803d" opacity="0.8"/>`);
    } else if (ch === '>' || ch === '<') {
      const dir = ch === '>' ? 1 : -1;
      out.push(`<rect x="${x + 5}" y="${y + 13}" width="${CELL - 10}" height="${CELL - 26}" rx="4" fill="#dc2626" opacity="0.85"/>`);
      out.push(`<path d="M${cx - 6 * dir} ${cy - 5} L${cx + 7 * dir} ${cy} L${cx - 6 * dir} ${cy + 5} Z" fill="#fff" opacity="0.95"/>`);
    } else if (ch === 'P') {
      out.push(`<circle cx="${cx}" cy="${cy}" r="14" fill="#f59e0b"/>`);
      out.push(`<circle cx="${cx}" cy="${cy}" r="14" fill="none" stroke="currentColor" stroke-width="2"/>`);
      out.push(`<text x="${cx}" y="${cy + 5}" font-family="${F}" font-size="14" font-weight="700" fill="#1f2937" text-anchor="middle">P</text>`);
    }
  }

  // Terrain caption on the right, once per band start.
  const isBandStart = index === 0 || ROWS[index - 1][1] !== terrain;
  if (isBandStart) {
    const captions = {
      song: 'Sông — nước làm chết đuối, ván trôi thì đứng được',
      duong: 'Đường — đâm vào xe là chết',
      co: 'Cỏ — đi lại bình thường, cây và đá chặn đường',
      bien: 'Tường biên — bò từ dưới lên',
    };
    out.push(
      `<text x="${LEFT + LANES * (CELL + GAP) + 12}" y="${y + CELL / 2 + 4}" fill="currentColor" font-family="${F}" font-size="12" opacity="0.85">${captions[terrain]}</text>`,
    );
  }
});

out.push(
  `<text x="${LEFT}" y="${height - 10}" fill="currentColor" font-family="${F}" font-size="12" opacity="0.65">Row tăng dần → hướng tiến tới</text>`,
);
out.push('</svg>');

console.log(out.join('\n'));
