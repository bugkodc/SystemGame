/**
 * Make every rendered mermaid diagram pannable and zoomable.
 *
 * Zoom is done by rewriting the SVG's `viewBox`, not by CSS `transform`.
 * A transformed layer gets rasterised once and then scaled, so the diagram
 * turns blurry the moment you zoom in; moving the viewBox re-renders the
 * vectors at every step and stays sharp at any magnification.
 *
 * astro-mermaid renders client-side into `<pre class="mermaid">`, so this waits
 * for the SVG to appear rather than running once at load.
 */
(() => {
  const MIN_SPAN_RATIO = 0.05; // deepest zoom in: 5% of the original viewBox
  const MAX_SPAN_RATIO = 6; // furthest zoom out
  const UPGRADED = 'data-mmd-zoom';

  function clamp(value, low, high) {
    return Math.min(high, Math.max(low, value));
  }

  function button(label, title, onClick) {
    const el = document.createElement('button');
    el.type = 'button';
    el.textContent = label;
    el.title = title;
    el.setAttribute('aria-label', title);
    el.addEventListener('click', (event) => {
      event.preventDefault();
      onClick();
    });
    return el;
  }

  function readViewBox(svg) {
    const raw = svg.getAttribute('viewBox');
    if (raw) {
      const [x, y, w, h] = raw.trim().split(/[\s,]+/).map(Number);
      if ([x, y, w, h].every(Number.isFinite) && w > 0 && h > 0) return { x, y, w, h };
    }
    // Mermaid always emits a viewBox, but fall back to the rendered box so a
    // missing one degrades to "no zoom" instead of a blank frame.
    const box = svg.getBBox?.();
    if (box && box.width > 0) return { x: box.x, y: box.y, w: box.width, h: box.height };
    return null;
  }

  function upgrade(pre) {
    const svg = pre.querySelector('svg');
    if (!svg || pre.hasAttribute(UPGRADED)) return;

    const base = readViewBox(svg);
    if (!base) return; // try again on a later mutation
    pre.setAttribute(UPGRADED, '');

    const figure = document.createElement('div');
    figure.className = 'mmd-figure';
    const viewport = document.createElement('div');
    viewport.className = 'mmd-viewport';

    pre.parentNode.insertBefore(figure, pre);
    viewport.appendChild(svg);
    figure.appendChild(viewport);
    pre.remove();

    // Let the SVG fill the frame and scale by viewBox alone. Mermaid's own
    // width/height/max-width would otherwise fight the layout — and an inline
    // `width="100%"` inside a shrink-to-fit parent collapses to nothing.
    svg.removeAttribute('width');
    svg.removeAttribute('height');
    svg.style.width = '100%';
    svg.style.height = '100%';
    svg.style.maxWidth = 'none';
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');

    let origin = base;
    const view = { ...base };
    let lastWritten = null;

    const apply = () => {
      lastWritten = `${view.x} ${view.y} ${view.w} ${view.h}`;
      svg.setAttribute('viewBox', lastWritten);
    };

    /*
     * Mermaid finishes laying the diagram out *after* it inserts the <svg>, and
     * rewrites the viewBox when it does. The MutationObserver fires on the
     * insert, so whatever we captured then may be a placeholder. Any viewBox we
     * did not write ourselves is therefore the real one — adopt it as the new
     * origin before acting on user input.
     */
    const syncFromSvg = () => {
      const current = svg.getAttribute('viewBox');
      if (current === lastWritten) return;
      const parsed = readViewBox(svg);
      if (!parsed) return;
      origin = parsed;
      Object.assign(view, parsed);
      lastWritten = current;
    };

    const reset = () => {
      syncFromSvg();
      Object.assign(view, origin);
      apply();
    };

    /** Pixels in the viewport -> user units in the SVG. */
    const unitsPerPixel = () => {
      const area = viewport.getBoundingClientRect();
      if (!area.width || !area.height) return null;
      // preserveAspectRatio=meet: the smaller scale wins, so both axes share it.
      const scale = Math.min(area.width / view.w, area.height / view.h);
      return { perPixel: 1 / scale, area };
    };

    const zoomBy = (factor, clientX, clientY) => {
      syncFromSvg();
      const metrics = unitsPerPixel();
      if (!metrics) return;
      const { area } = metrics;

      const nextW = clamp(view.w * factor, origin.w * MIN_SPAN_RATIO, origin.w * MAX_SPAN_RATIO);
      const nextH = view.h * (nextW / view.w);

      // Keep the point under the cursor anchored.
      const scale = Math.min(area.width / view.w, area.height / view.h);
      const offsetX = (area.width - view.w * scale) / 2;
      const offsetY = (area.height - view.h * scale) / 2;
      const userX = view.x + (clientX - area.left - offsetX) / scale;
      const userY = view.y + (clientY - area.top - offsetY) / scale;

      view.x = userX - (userX - view.x) * (nextW / view.w);
      view.y = userY - (userY - view.y) * (nextH / view.h);
      view.w = nextW;
      view.h = nextH;
      apply();
    };

    viewport.addEventListener(
      'wheel',
      (event) => {
        event.preventDefault();
        zoomBy(event.deltaY < 0 ? 1 / 1.15 : 1.15, event.clientX, event.clientY);
      },
      { passive: false },
    );

    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    viewport.addEventListener('pointerdown', (event) => {
      syncFromSvg();
      dragging = true;
      lastX = event.clientX;
      lastY = event.clientY;
      viewport.classList.add('is-panning');
      viewport.setPointerCapture?.(event.pointerId);
    });

    viewport.addEventListener('pointermove', (event) => {
      if (!dragging) return;
      const metrics = unitsPerPixel();
      if (!metrics) return;
      view.x -= (event.clientX - lastX) * metrics.perPixel;
      view.y -= (event.clientY - lastY) * metrics.perPixel;
      lastX = event.clientX;
      lastY = event.clientY;
      apply();
    });

    const endDrag = () => {
      dragging = false;
      viewport.classList.remove('is-panning');
    };
    viewport.addEventListener('pointerup', endDrag);
    viewport.addEventListener('pointercancel', endDrag);

    const centre = () => {
      const area = viewport.getBoundingClientRect();
      return [area.left + area.width / 2, area.top + area.height / 2];
    };

    const controls = document.createElement('div');
    controls.className = 'mmd-controls';
    controls.append(
      button('+', 'Phóng to', () => zoomBy(1 / 1.3, ...centre())),
      button('−', 'Thu nhỏ', () => zoomBy(1.3, ...centre())),
      button('⤢', 'Vừa khung', reset),
      button('⛶', 'Toàn màn hình', () => {
        if (document.fullscreenElement === figure) document.exitFullscreen();
        else figure.requestFullscreen?.();
      }),
    );
    figure.appendChild(controls);

    const hint = document.createElement('div');
    hint.className = 'mmd-hint';
    hint.textContent = 'Kéo để di chuyển · lăn chuột để phóng to';
    figure.appendChild(hint);
  }

  const sweep = () => document.querySelectorAll('pre.mermaid').forEach(upgrade);

  new MutationObserver(sweep).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', sweep);
  sweep();
})();
