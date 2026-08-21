// Generate the "ván trôi" before/after panels: the log drifts one lane right and
// the player rides along, so the player's Lane changes without any input.
const CELL = 52;
const GAP = 2;
const LANES = [3, 4, 5, 6, 7];
const PANEL_LEFT = 46;
const PANEL_GAP = 70;
const ROW_Y = 54;

const F = 'system-ui,sans-serif';
const panelWidth = PANEL_LEFT + LANES.length * (CELL + GAP);

/** log = lanes covered by the drifting log; player = lane the player occupies */
function panel(originX, title, log, player, caption) {
  const out = [`<g transform="translate(${originX} 0)">`];

  out.push(
    `<text x="0" y="20" fill="currentColor" font-family="${F}" font-size="14" font-weight="600">${title}</text>`,
  );

  out.push(`<g fill="currentColor" font-family="${F}" font-size="11" opacity="0.65" text-anchor="middle">`);
  out.push(`<text x="${PANEL_LEFT - 14}" y="44" text-anchor="end">Lane</text>`);
  LANES.forEach((lane, i) => {
    out.push(`<text x="${PANEL_LEFT + i * (CELL + GAP) + CELL / 2}" y="44">${lane}</text>`);
  });
  out.push('</g>');

  out.push(
    `<text x="${PANEL_LEFT - 14}" y="${ROW_Y + CELL / 2 + 4}" fill="currentColor" font-family="${F}" font-size="11" opacity="0.65" text-anchor="end">Row 7</text>`,
  );

  LANES.forEach((lane, i) => {
    const x = PANEL_LEFT + i * (CELL + GAP);
    out.push(`<rect x="${x}" y="${ROW_Y}" width="${CELL}" height="${CELL}" rx="4" fill="#3b82f6" opacity="0.22"/>`);
    out.push(
      `<rect x="${x}" y="${ROW_Y}" width="${CELL}" height="${CELL}" rx="4" fill="none" stroke="currentColor" stroke-width="1" opacity="0.18"/>`,
    );
  });

  // The log as one continuous plank across its lanes.
  const first = LANES.indexOf(log[0]);
  const span = log.length * (CELL + GAP) - GAP;
  out.push(
    `<rect x="${PANEL_LEFT + first * (CELL + GAP) + 2}" y="${ROW_Y + 10}" width="${span - 4}" height="${CELL - 20}" rx="4" fill="#a16207" opacity="0.8"/>`,
  );

  const px = PANEL_LEFT + LANES.indexOf(player) * (CELL + GAP) + CELL / 2;
  const py = ROW_Y + CELL / 2;
  out.push(`<circle cx="${px}" cy="${py}" r="15" fill="#f59e0b"/>`);
  out.push(`<circle cx="${px}" cy="${py}" r="15" fill="none" stroke="currentColor" stroke-width="2"/>`);
  out.push(
    `<text x="${px}" y="${py + 5}" font-family="${F}" font-size="14" font-weight="700" fill="#1f2937" text-anchor="middle">P</text>`,
  );

  caption.forEach((line, i) => {
    out.push(
      `<text x="${PANEL_LEFT}" y="${ROW_Y + CELL + 26 + i * 17}" fill="currentColor" font-family="${F}" font-size="12" opacity="0.8">${line}</text>`,
    );
  });

  out.push('</g>');
  return out.join('\n');
}

const width = panelWidth * 2 + PANEL_GAP;
const height = ROW_Y + CELL + 90;

console.log(
  [
    `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Ván trôi chở người chơi: sau hai giây ván trôi sang phải một ô, người chơi trôi theo mà không tự di chuyển" style="width:100%;max-width:${width}px;height:auto;color:var(--sl-color-text)">`,
    panel(0, 'Thời điểm T', [4, 5], 4, ['Người chơi đứng trên', 'đầu bên trái của ván']),
    panel(panelWidth + PANEL_GAP, 'Thời điểm T + 2 giây', [5, 6], 5, [
      'Ván đã trôi sang phải 1 ô,',
      'người chơi trôi theo',
    ]),
    // Arrow between the two panels.
    `<path d="M${panelWidth + 12} ${ROW_Y + CELL / 2} L${panelWidth + PANEL_GAP - 12} ${ROW_Y + CELL / 2}" stroke="currentColor" stroke-width="2.5" fill="none" marker-end="url(#drift-arrow)" opacity="0.7"/>`,
    `<text x="${panelWidth + PANEL_GAP / 2}" y="${ROW_Y + CELL / 2 - 12}" fill="currentColor" font-family="${F}" font-size="11" opacity="0.7" text-anchor="middle">2s</text>`,
    '<defs><marker id="drift-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="currentColor"/></marker></defs>',
    '</svg>',
  ].join('\n'),
);
