// Generate the opening situation of the walkthrough: player on grass at (47,5),
// a log covering lanes 4-6 on the river row above.
const CELL = 54;
const GAP = 2;
const LANES = [3, 4, 5, 6, 7];
const LEFT = 66;
const TOP = 34;

const F = 'system-ui,sans-serif';

const ROWS = [
  { row: 48, terrain: '#3b82f6', opacity: 0.22, log: [4, 5, 6], caption: 'SÔNG — khúc gỗ có ObstacleId 4803' },
  { row: 47, terrain: '#22c55e', opacity: 0.18, player: 5, caption: 'CỎ — bạn đang ở đây' },
];

const width = LEFT + LANES.length * (CELL + GAP) + 300;
const height = TOP + ROWS.length * (CELL + GAP) + 30;

const out = [
  `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Tình huống xuất phát: người chơi ở Row 47 Lane 5 trên cỏ, khúc gỗ phủ Lane 4 đến 6 ở Row 48 trên sông" style="width:100%;max-width:${width}px;height:auto;color:var(--sl-color-text)">`,
];

out.push(`<g fill="currentColor" font-family="${F}" font-size="11" opacity="0.65" text-anchor="middle">`);
out.push(`<text x="${LEFT - 14}" y="${TOP - 10}" text-anchor="end">Lane</text>`);
LANES.forEach((lane, i) => {
  out.push(`<text x="${LEFT + i * (CELL + GAP) + CELL / 2}" y="${TOP - 10}">${lane}</text>`);
});
out.push('</g>');

ROWS.forEach((spec, index) => {
  const y = TOP + index * (CELL + GAP);

  out.push(
    `<text x="${LEFT - 14}" y="${y + CELL / 2 + 4}" fill="currentColor" font-family="${F}" font-size="11" opacity="0.65" text-anchor="end">Row ${spec.row}</text>`,
  );

  LANES.forEach((lane, i) => {
    const x = LEFT + i * (CELL + GAP);
    out.push(`<rect x="${x}" y="${y}" width="${CELL}" height="${CELL}" rx="4" fill="${spec.terrain}" opacity="${spec.opacity}"/>`);
    out.push(
      `<rect x="${x}" y="${y}" width="${CELL}" height="${CELL}" rx="4" fill="none" stroke="currentColor" stroke-width="1" opacity="0.18"/>`,
    );
  });

  if (spec.log) {
    const first = LANES.indexOf(spec.log[0]);
    const span = spec.log.length * (CELL + GAP) - GAP;
    out.push(
      `<rect x="${LEFT + first * (CELL + GAP) + 2}" y="${y + 11}" width="${span - 4}" height="${CELL - 22}" rx="4" fill="#a16207" opacity="0.8"/>`,
    );
  }

  if (spec.player !== undefined) {
    const px = LEFT + LANES.indexOf(spec.player) * (CELL + GAP) + CELL / 2;
    const py = y + CELL / 2;
    out.push(`<circle cx="${px}" cy="${py}" r="15" fill="#f59e0b"/>`);
    out.push(`<circle cx="${px}" cy="${py}" r="15" fill="none" stroke="currentColor" stroke-width="2"/>`);
    out.push(
      `<text x="${px}" y="${py + 5}" font-family="${F}" font-size="14" font-weight="700" fill="#1f2937" text-anchor="middle">P</text>`,
    );
  }

  out.push(
    `<text x="${LEFT + LANES.length * (CELL + GAP) + 14}" y="${y + CELL / 2 + 4}" fill="currentColor" font-family="${F}" font-size="12" opacity="0.85">${spec.caption}</text>`,
  );
});

// The move being traced: (47,5) up to (48,5).
const upX = LEFT + LANES.indexOf(5) * (CELL + GAP) + CELL / 2;
out.push(
  `<path d="M${upX} ${TOP + CELL + GAP + 8} L${upX} ${TOP + CELL - 6}" stroke="currentColor" stroke-width="3" fill="none" marker-end="url(#wt-arrow)"/>`,
);
out.push(
  `<text x="${LEFT}" y="${height - 8}" fill="currentColor" font-family="${F}" font-size="12" opacity="0.75">Bạn vuốt lên: (47, 5) → (48, 5), nhảy lên khúc gỗ</text>`,
);
out.push(
  '<defs><marker id="wt-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="currentColor"/></marker></defs>',
);
out.push('</svg>');

console.log(out.join('\n'));
