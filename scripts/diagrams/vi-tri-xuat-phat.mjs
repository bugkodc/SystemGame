// Generate the spawn-lane diagram: player 0 takes the middle lane, the rest
// alternate outward around it.
const CELL = 52;
const GAP = 2;
const LANES = 10;
const LEFT = 62;
const TOP = 34;

const F = 'system-ui,sans-serif';

// lane -> which player spawns there, in join order
const SPAWN = { 5: 0, 4: 1, 6: 2, 3: 3, 7: 4 };

const width = LEFT + LANES * (CELL + GAP) + 20;
const height = TOP + CELL + 74;

const out = [
  `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Vị trí xuất phát: người chơi thứ nhất ở Lane 5 giữa lưới, người thứ hai Lane 4, thứ ba Lane 6, thứ tư Lane 3, thứ năm Lane 7" style="width:100%;max-width:${width}px;height:auto;color:var(--sl-color-text)">`,
];

out.push(`<g fill="currentColor" font-family="${F}" font-size="11" opacity="0.65" text-anchor="middle">`);
out.push(`<text x="${LEFT - 14}" y="${TOP - 10}" text-anchor="end">Lane</text>`);
for (let l = 0; l < LANES; l += 1) {
  out.push(`<text x="${LEFT + l * (CELL + GAP) + CELL / 2}" y="${TOP - 10}">${l}</text>`);
}
out.push('</g>');

for (let l = 0; l < LANES; l += 1) {
  const x = LEFT + l * (CELL + GAP);
  const player = SPAWN[l];
  const isMiddle = l === 5;

  out.push(
    `<rect x="${x}" y="${TOP}" width="${CELL}" height="${CELL}" rx="5" fill="#22c55e" opacity="${isMiddle ? 0.3 : 0.14}"/>`,
  );
  out.push(
    `<rect x="${x}" y="${TOP}" width="${CELL}" height="${CELL}" rx="5" fill="none" stroke="currentColor" stroke-width="${isMiddle ? 2.5 : 1}" opacity="${isMiddle ? 0.7 : 0.18}"/>`,
  );

  if (player !== undefined) {
    const cx = x + CELL / 2;
    const cy = TOP + CELL / 2;
    const shade = player === 0 ? '#f59e0b' : '#93c5fd';
    out.push(`<circle cx="${cx}" cy="${cy}" r="16" fill="${shade}"/>`);
    out.push(`<circle cx="${cx}" cy="${cy}" r="16" fill="none" stroke="currentColor" stroke-width="2"/>`);
    out.push(
      `<text x="${cx}" y="${cy + 5}" font-family="${F}" font-size="13" font-weight="700" fill="#1f2937" text-anchor="middle">P${player}</text>`,
    );
  }
}

const midX = LEFT + 5 * (CELL + GAP) + CELL / 2;
out.push(
  `<path d="M${midX} ${TOP + CELL + 6} L${midX} ${TOP + CELL + 20}" stroke="currentColor" stroke-width="2" opacity="0.6"/>`,
);
out.push(
  `<text x="${midX}" y="${TOP + CELL + 36}" fill="currentColor" font-family="${F}" font-size="12" opacity="0.8" text-anchor="middle">giữa lưới — Lane 5 khi có 10 Lane</text>`,
);
out.push(
  `<text x="${LEFT}" y="${height - 8}" fill="currentColor" font-family="${F}" font-size="12" opacity="0.7">P0 vào trước nhất, rồi toả dần ra hai bên: trái, phải, trái, phải…</text>`,
);
out.push('</svg>');

console.log(out.join('\n'));
