// Generate the ADR-0001 illustration: storing an absolute Lane goes stale as
// soon as the log drifts, but "one cell from the head of the log" never does.
const CELL = 50;
const GAP = 2;
const LANES = [3, 4, 5, 6, 7];
const LEFT = 48;
const TOP = 46;
const PANEL_GAP = 64;

const F = 'system-ui,sans-serif';
const panelWidth = LEFT + LANES.length * (CELL + GAP);

function panel(originX, title, log, player, notes) {
  const out = [`<g transform="translate(${originX} 0)">`];

  out.push(
    `<text x="0" y="16" fill="currentColor" font-family="${F}" font-size="14" font-weight="600">${title}</text>`,
  );

  out.push(`<g fill="currentColor" font-family="${F}" font-size="11" opacity="0.65" text-anchor="middle">`);
  out.push(`<text x="${LEFT - 12}" y="${TOP - 8}" text-anchor="end">Lane</text>`);
  LANES.forEach((lane, i) => {
    out.push(`<text x="${LEFT + i * (CELL + GAP) + CELL / 2}" y="${TOP - 8}">${lane}</text>`);
  });
  out.push('</g>');

  out.push(
    `<text x="${LEFT - 12}" y="${TOP + CELL / 2 + 4}" fill="currentColor" font-family="${F}" font-size="11" opacity="0.65" text-anchor="end">Row 7</text>`,
  );

  LANES.forEach((lane, i) => {
    const x = LEFT + i * (CELL + GAP);
    out.push(`<rect x="${x}" y="${TOP}" width="${CELL}" height="${CELL}" rx="4" fill="#3b82f6" opacity="0.2"/>`);
    out.push(
      `<rect x="${x}" y="${TOP}" width="${CELL}" height="${CELL}" rx="4" fill="none" stroke="currentColor" stroke-width="1" opacity="0.18"/>`,
    );
  });

  const first = LANES.indexOf(log[0]);
  const span = log.length * (CELL + GAP) - GAP;
  out.push(
    `<rect x="${LEFT + first * (CELL + GAP) + 2}" y="${TOP + 10}" width="${span - 4}" height="${CELL - 20}" rx="4" fill="#a16207" opacity="0.8"/>`,
  );

  // Mark the head of the log.
  const headX = LEFT + first * (CELL + GAP) + CELL / 2;
  out.push(
    `<path d="M${headX} ${TOP - 2} L${headX} ${TOP + 8}" stroke="currentColor" stroke-width="2" opacity="0.55"/>`,
  );

  const px = LEFT + LANES.indexOf(player) * (CELL + GAP) + CELL / 2;
  const py = TOP + CELL / 2;
  out.push(`<circle cx="${px}" cy="${py}" r="14" fill="#f59e0b"/>`);
  out.push(`<circle cx="${px}" cy="${py}" r="14" fill="none" stroke="currentColor" stroke-width="2"/>`);
  out.push(
    `<text x="${px}" y="${py + 5}" font-family="${F}" font-size="13" font-weight="700" fill="#1f2937" text-anchor="middle">P</text>`,
  );

  notes.forEach((line, i) => {
    out.push(
      `<text x="${LEFT}" y="${TOP + CELL + 24 + i * 17}" fill="currentColor" font-family="${F}" font-size="12" opacity="0.85">${line}</text>`,
    );
  });

  out.push('</g>');
  return out.join('\n');
}

const width = panelWidth * 2 + PANEL_GAP;
const height = TOP + CELL + 84;

console.log(
  [
    `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Sau hai giây khúc gỗ trôi một ô: Lane tuyệt đối của người chơi đổi từ 5 sang 6, nhưng khoảng cách tới đầu gỗ vẫn là một ô" style="width:100%;max-width:${width}px;height:auto;color:var(--sl-color-text)">`,
    panel(0, 'Giây 10.0', [4, 5, 6], 5, ['Đầu gỗ ở Lane 4', 'Người chơi ở Lane 5']),
    panel(panelWidth + PANEL_GAP, 'Giây 12.0', [5, 6, 7], 6, ['Đầu gỗ ở Lane 5', 'Người chơi ở Lane 6']),
    `<path d="M${panelWidth + 10} ${TOP + CELL / 2} L${panelWidth + PANEL_GAP - 10} ${TOP + CELL / 2}" stroke="currentColor" stroke-width="2.5" fill="none" marker-end="url(#seat-arrow)" opacity="0.7"/>`,
    `<text x="${panelWidth + PANEL_GAP / 2}" y="${TOP + CELL / 2 - 12}" fill="currentColor" font-family="${F}" font-size="11" opacity="0.7" text-anchor="middle">2s</text>`,
    `<text x="0" y="${height - 8}" fill="currentColor" font-family="${F}" font-size="12" opacity="0.8">Lane tuyệt đối đổi 5 → 6. Nhưng khoảng cách tới đầu gỗ vẫn là 1 ô — đó là thứ đáng lưu.</text>`,
    '<defs><marker id="seat-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="currentColor"/></marker></defs>',
    '</svg>',
  ].join('\n'),
);
