const WIDE_QUERY = "(min-width: 1600px)";
const NAV_GAP_PX = 20;

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

function isWideLayout() {
  return window.matchMedia(WIDE_QUERY).matches;
}

function layoutFrame(opening, eased) {
  const wide = isWideLayout();
  let panelFr;
  let archiveFr;
  let cols;

  if (opening) {
    panelFr = wide ? 3 * eased : eased;
    archiveFr = wide ? 1 + 4 * eased : 1;
    cols = Math.round(8 - 4 * eased);
  } else {
    panelFr = wide ? 3 * (1 - eased) : 1 - eased;
    archiveFr = wide ? 1 + 4 * (1 - eased) : 1;
    cols = Math.round(4 + 4 * eased);
  }

  cols = Math.min(8, Math.max(4, cols));

  const gapPx = opening ? NAV_GAP_PX * eased : NAV_GAP_PX * (1 - eased);

  return {
    gridTemplateColumns: `minmax(0, ${panelFr}fr) minmax(0, ${archiveFr}fr)`,
    gridCols: String(cols),
    gap: `${gapPx}px`,
  };
}

function splitNavLeftPx(headerWidth) {
  const wide = isWideLayout();
  const panelFr = wide ? 3 : 1;
  const archiveFr = wide ? 5 : 1;
  return (panelFr / (panelFr + archiveFr)) * (headerWidth - NAV_GAP_PX);
}

function navLayoutFrame(opening, eased, headerWidth, closedStartWidth) {
  const splitLeft = splitNavLeftPx(headerWidth);
  const leftPx = opening
    ? closedStartWidth + (splitLeft - closedStartWidth) * eased
    : splitLeft + (closedStartWidth - splitLeft) * eased;

  return {
    gridTemplateColumns: `minmax(0, ${leftPx}px) minmax(0, 1fr)`,
    gap: `${NAV_GAP_PX}px`,
  };
}

/**
 * Eases the archive column wider/narrower while stepping --grid-cols so tiles reflow live.
 * When `header` is passed, its two-column grid eases in sync so filters track the archive edge.
 */
export function animateArchiveLayout(
  app,
  durationMs,
  opening,
  header = null,
  closedStartWidth = null
) {
  if (!app || prefersReducedMotion()) {
    return Promise.resolve();
  }

  const navStart = header?.querySelector(".site-nav__start");
  const startWidth = closedStartWidth ?? navStart?.offsetWidth ?? 0;
  const headerWidth = header?.getBoundingClientRect().width ?? 0;

  return new Promise((resolve) => {
    app.classList.add("panel-layout-interpolating");
    if (header) header.classList.add("panel-nav-interpolating");
    const start = performance.now();

    const step = (now) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = easeInOutCubic(t);
      const frame = layoutFrame(opening, eased);

      app.style.gridTemplateColumns = frame.gridTemplateColumns;
      app.style.setProperty("--grid-cols", frame.gridCols);
      app.style.gap = frame.gap;

      if (header && headerWidth > 0) {
        const navFrame = navLayoutFrame(opening, eased, headerWidth, startWidth);
        header.style.gridTemplateColumns = navFrame.gridTemplateColumns;
        header.style.gap = navFrame.gap;
      }

      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        resolve();
      }
    };

    requestAnimationFrame(step);
  });
}

/** Apply final panel/archive classes first, then drop inline frame styles in the same frame. */
export function releaseArchiveLayoutInterpolation(app, header = null) {
  if (app) {
    app.style.removeProperty("grid-template-columns");
    app.style.removeProperty("--grid-cols");
    app.style.removeProperty("gap");
    app.classList.remove("panel-layout-interpolating");
  }

  if (header) {
    header.style.removeProperty("grid-template-columns");
    header.style.removeProperty("gap");
    header.classList.remove("panel-nav-interpolating");
  }
}