/**
 * Make every rendered mermaid diagram pannable and zoomable.
 *
 * astro-mermaid renders client-side into `<pre class="mermaid">`, so this waits
 * for the SVG to appear rather than running once at load. Diagrams stay usable
 * without this script: the SVG is already in the page, it just cannot be
 * dragged.
 */
(() => {
  const MIN_SCALE = 0.2;
  const MAX_SCALE = 8;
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

  function upgrade(pre) {
    const svg = pre.querySelector('svg');
    if (!svg || pre.hasAttribute(UPGRADED)) return;
    pre.setAttribute(UPGRADED, '');

    const figure = document.createElement('div');
    figure.className = 'mmd-figure';

    const viewport = document.createElement('div');
    viewport.className = 'mmd-viewport';

    const stage = document.createElement('div');
    stage.className = 'mmd-stage';

    pre.parentNode.insertBefore(figure, pre);
    stage.appendChild(svg);
    viewport.appendChild(stage);
    figure.appendChild(viewport);
    pre.remove();

    let scale = 1;
    let x = 0;
    let y = 0;

    const apply = () => {
      stage.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
    };

    const fit = () => {
      const box = svg.getBoundingClientRect();
      const area = viewport.getBoundingClientRect();
      if (!box.width || !area.width) return false;
      // getBoundingClientRect already includes the current scale.
      const natural = box.width / scale;
      const naturalHeight = box.height / scale;
      scale = clamp(Math.min(area.width / natural, area.height / naturalHeight, 1), MIN_SCALE, MAX_SCALE);
      x = (area.width - natural * scale) / 2;
      y = (area.height - naturalHeight * scale) / 2;
      apply();
      return true;
    };

    // Layout is not always settled on the first frame — fonts and the SVG's own
    // sizing land late. Retry briefly rather than leaving the diagram unfitted.
    const fitWhenMeasurable = (attempts = 12) => {
      if (fit() || attempts <= 0) return;
      requestAnimationFrame(() => fitWhenMeasurable(attempts - 1));
    };

    const zoomBy = (factor, originX, originY) => {
      const next = clamp(scale * factor, MIN_SCALE, MAX_SCALE);
      if (next === scale) return;
      // Keep the point under the cursor pinned while zooming.
      x = originX - ((originX - x) * next) / scale;
      y = originY - ((originY - y) * next) / scale;
      scale = next;
      apply();
    };

    viewport.addEventListener(
      'wheel',
      (event) => {
        event.preventDefault();
        const area = viewport.getBoundingClientRect();
        zoomBy(event.deltaY < 0 ? 1.15 : 1 / 1.15, event.clientX - area.left, event.clientY - area.top);
      },
      { passive: false },
    );

    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    viewport.addEventListener('pointerdown', (event) => {
      dragging = true;
      lastX = event.clientX;
      lastY = event.clientY;
      viewport.classList.add('is-panning');
      viewport.setPointerCapture(event.pointerId);
    });

    viewport.addEventListener('pointermove', (event) => {
      if (!dragging) return;
      x += event.clientX - lastX;
      y += event.clientY - lastY;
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

    const controls = document.createElement('div');
    controls.className = 'mmd-controls';
    const centre = () => {
      const area = viewport.getBoundingClientRect();
      return [area.width / 2, area.height / 2];
    };
    controls.append(
      button('+', 'Phóng to', () => zoomBy(1.3, ...centre())),
      button('−', 'Thu nhỏ', () => zoomBy(1 / 1.3, ...centre())),
      button('⤢', 'Vừa khung', () => fitWhenMeasurable()),
      button('⛶', 'Toàn màn hình', () => {
        if (document.fullscreenElement === figure) document.exitFullscreen();
        else figure.requestFullscreen?.().then(() => setTimeout(fitWhenMeasurable, 60));
      }),
    );
    figure.appendChild(controls);

    const hint = document.createElement('div');
    hint.className = 'mmd-hint';
    hint.textContent = 'Kéo để di chuyển · lăn chuột để phóng to';
    figure.appendChild(hint);

    // The SVG carries its own inline max-width from mermaid; drop it so the
    // diagram can grow past the column width once zoomed.
    svg.style.maxWidth = 'none';
    fitWhenMeasurable();
    window.addEventListener('resize', () => fitWhenMeasurable(3));
    document.addEventListener('fullscreenchange', () => {
      if (document.fullscreenElement === figure) setTimeout(fitWhenMeasurable, 60);
    });
  }

  const sweep = () => document.querySelectorAll('pre.mermaid').forEach(upgrade);

  new MutationObserver(sweep).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', sweep);
  sweep();
})();
