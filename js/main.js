import "../css/tokens.css";
import "../css/layout.css";
import "../css/panel.css";
import "../css/views.css";
import site from "../content/site.json";
import { slugify } from "./slug.js";
import {
  renderContributorPage,
  renderItemDetail,
  renderWorkGrid,
  subpageBackMarkup,
} from "./views.js";
import { initPanelInfiniteScroll } from "./panel-loop.js";
import { clockWidgetHtml, initPanelClocks } from "./panel-clock.js";
import { wireframesWidgetHtml, initPanelWireframes } from "./panel-wireframes.js";
import { alumniWidgetHtml, initPanelAlumni } from "./panel-alumni.js";
import { historyBlockHtml, initPanelHistory } from "./panel-history.js";
import { initPanelBouncingTitles } from "./panel-bouncing-titles.js";
import {
  animateArchiveLayout,
  releaseArchiveLayoutInterpolation,
} from "./archive-layout-animate.js";
const app = document.querySelector(".app");
const panelRoot = document.querySelector("#panel");
const viewRoot = document.querySelector("#view");
const archiveScroll = document.querySelector(".archive__body");
const navRoot = document.querySelector("#nav");
const headerRoot = document.querySelector("#archive-header");
const panelToggle = document.querySelector("#panel-toggle");

const STORAGE_KEY = "design-archive-panel-open";
const ARCHIVE_SHIFT_MS = 650;
const PANEL_SLIDE_MS = 800;
const DRAWER_MS = PANEL_SLIDE_MS;

// Measure the rendered navigation, including font and responsive size changes.
function syncNavHeight() {
  document.documentElement.style.setProperty(
    "--site-nav-height",
    `${headerRoot.getBoundingClientRect().height}px`,
  );
}

syncNavHeight();
new ResizeObserver(syncNavHeight).observe(headerRoot);

let panelAnimating = false;

function shuffleArray(items) {
  const shuffled = items.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

let shuffledGrid = shuffleArray(site.grid);
const itemsById = new Map(site.grid.map((item) => [item.id, item]));

function contributorForSlug(slug) {
  const profile = site.contributors[slug];
  if (profile) return profile;

  const match = site.grid.find((item) => slugify(item.by) === slug);
  if (!match) return null;

  return {
    name: match.by,
    role: "Designer",
    livesIn: "—",
    listening: "—",
    favoriteMovie: "—",
  };
}

function itemsForContributor(slug) {
  return shuffledGrid.filter((item) => slugify(item.by) === slug);
}

function parseRoute() {
  const raw = location.hash.replace(/^#/, "").trim();
  const path = raw.startsWith("/") ? raw : `/${raw}`;
  const parts = path.split("/").filter(Boolean);

  if (parts.length === 0 || parts[0] === "work") {
    return { name: "work", category: parts[1] || "all" };
  }
  if (parts[0] === "i" && parts[1]) {
    return { name: "item", id: parts[1] };
  }
  if (parts[0] === "c" && parts[1]) {
    return { name: "contributor", slug: parts[1] };
  }
  return { name: "work", category: "all" };
}

function categoryHref(slug) {
  return slug === "all" ? "#/work" : `#/work/${slug}`;
}

function gridForCategory(categorySlug) {
  if (categorySlug === "all") return shuffledGrid;
  const category = site.categories?.find((c) => c.slug === categorySlug);
  if (!category?.folder) return shuffledGrid;
  return shuffledGrid.filter((item) => item.folder === category.folder);
}

function navigate(to) {
  if (location.hash !== to) {
    location.hash = to;
  } else {
    renderRoute();
  }
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function syncPanelToggle() {
  if (!panelToggle) return;
  const open = !app.classList.contains("panel-closed");
  const arrow = panelToggle.querySelector(".nav-about__arrow");
  const label = panelToggle.querySelector(".nav-about__label");
  if (arrow) arrow.textContent = open ? "←" : "→";
  if (label) label.textContent = open ? "Hide" : "About";
  panelToggle.setAttribute("aria-expanded", String(open));
}

function syncPanelChrome(open) {
  localStorage.setItem(STORAGE_KEY, open ? "1" : "0");
  syncPanelToggle();
  const route = parseRoute();
  if (route.name === "work") {
    renderNav(route.category || "all");
  } else {
    renderNav(null);
  }
}

function setPanelOpenImmediate(open) {
  app.classList.toggle("panel-closed", !open);
  headerRoot.classList.toggle("panel-closed", !open);
  app.classList.remove(
    "panel-opening",
    "panel-reveal",
    "panel-hiding",
    "panel-animating"
  );
  headerRoot.classList.remove("panel-opening", "panel-animating");
  syncPanelChrome(open);
}

async function animatePanelOpen() {
  if (panelAnimating || !app.classList.contains("panel-closed")) return;
  panelAnimating = true;
  if (panelToggle) panelToggle.disabled = true;

  const navStartWidth =
    headerRoot.querySelector(".site-nav__start")?.offsetWidth ?? 0;

  app.classList.add("panel-animating", "panel-opening", "panel-reveal");
  headerRoot.classList.add("panel-animating", "panel-opening");
  app.classList.remove("panel-closed");
  headerRoot.classList.remove("panel-closed");

  await animateArchiveLayout(app, DRAWER_MS, true, headerRoot, navStartWidth);

  app.classList.remove("panel-opening", "panel-reveal");
  headerRoot.classList.remove("panel-opening");
  releaseArchiveLayoutInterpolation(app, headerRoot);
  app.classList.remove("panel-animating");
  headerRoot.classList.remove("panel-animating");
  syncPanelChrome(true);

  panelAnimating = false;
  if (panelToggle) panelToggle.disabled = false;
}

async function animatePanelClose() {
  if (panelAnimating || app.classList.contains("panel-closed")) return;
  panelAnimating = true;
  if (panelToggle) panelToggle.disabled = true;

  app.classList.add("panel-animating", "panel-hiding");
  headerRoot.classList.add("panel-animating");
  app.classList.remove("panel-reveal");

  const navStartWidth =
    headerRoot.querySelector(".site-nav__start")?.offsetWidth ?? 0;

  await animateArchiveLayout(app, DRAWER_MS, false, headerRoot, navStartWidth);

  app.classList.remove("panel-hiding");
  app.classList.add("panel-closed");
  headerRoot.classList.add("panel-closed");
  headerRoot.classList.remove("panel-opening");
  releaseArchiveLayoutInterpolation(app, headerRoot);
  app.classList.remove("panel-animating");
  headerRoot.classList.remove("panel-animating");
  syncPanelChrome(false);

  panelAnimating = false;
  if (panelToggle) panelToggle.disabled = false;
}

function setPanelOpen(open) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    setPanelOpenImmediate(open);
    return Promise.resolve();
  }
  return open ? animatePanelOpen() : animatePanelClose();
}

function panelSegmentHtml(panel, { includeApplyId, clone = false } = {}) {
  const widgets = panel.widgets
    .map((w) => {
      if (w.type === "clock") return clockWidgetHtml(w.color);
      if (w.type === "wireframes") return wireframesWidgetHtml(w.color, w.label);
      if (w.type === "alumni") {
        return alumniWidgetHtml(
          w.color,
          panel.alumniTitle ?? "Alumni",
          panel.alumni ?? [],
          site.contributors,
          panel.alumniIntro
        );
      }
      const label = w.label
        ? `<span class="panel-section-title">${w.label}</span>`
        : "";
      return `<div class="panel-widget panel-widget--${w.color}">${label}</div>`;
    })
    .join("");

  const applyAttr = includeApplyId ? ' href="#apply" id="apply"' : ' href="#apply"';
  const heroLines = String(panel.title)
    .split(/\.+/)
    .map((part) => part.trim())
    .filter(Boolean);
  const heroTitle =
    heroLines.length >= 2
      ? `<h1 class="panel-hero-title">${heroLines.map((line) => `<span class="panel-hero-title__line">${line}</span>`).join("")}</h1>`
      : `<h1 class="panel-hero-title">${panel.title}</h1>`;

  const heroBadge = panel.heroTitle ?? "Welcome";

  return `
    <section class="panel-block panel-block--hero">
      <h2 class="panel-section-title hero-label">${heroBadge}</h2>
      ${heroTitle}
    </section>
    <section class="panel-block panel-block--intro">
      <h2 class="panel-section-title intro-label">${panel.introLabel ?? "About"}</h2>
      <p>${panel.intro}</p>
    </section>
    ${historyBlockHtml(panel)}
    <a class="panel-block panel-block--cta"${applyAttr}>
      <span class="panel-cta__label">${panel.applyLabel}</span>
    </a>
    <div class="panel-widgets">${widgets}</div>
  `;
}

function renderPanel(panel) {
  const segment = panelSegmentHtml(panel, { includeApplyId: true });
  panelRoot.innerHTML = `
    <div class="panel__segments">
      <div class="panel__segment">${segment}</div>
      <div class="panel__segment" aria-hidden="true">${panelSegmentHtml(panel, { clone: true })}</div>
    </div>
  `;
  initPanelInfiniteScroll(panelRoot);
  initPanelClocks(panelRoot);
  initPanelWireframes(panelRoot);
  initPanelAlumni(panelRoot);
  initPanelHistory(panelRoot);
  initPanelBouncingTitles(panelRoot);
}

function renderNav(activeCategory) {
  const categories = site.categories ?? [{ slug: "all", label: "All" }];
  navRoot.innerHTML = categories
    .map((cat) => {
      const current =
        activeCategory && cat.slug === activeCategory
          ? ' aria-current="page"'
          : "";
      return `<li><a href="${categoryHref(cat.slug)}" data-category="${cat.slug}"${current}>${cat.label}</a></li>`;
    })
    .join("");
}

function setHeaderMode(mode) {
  headerRoot.dataset.mode = mode;
}

function renderRoute() {
  const route = parseRoute();
  setHeaderMode(route.name === "work" ? "work" : "detail");

  if (route.name === "work") {
    const category = route.category || "all";
    const items = gridForCategory(category);
    const catLabel =
      site.categories?.find((c) => c.slug === category)?.label ?? "All";
    document.title =
      category === "all"
        ? "Figma.Design — All"
        : `Figma.Design — ${catLabel}`;
    renderNav(category);
    viewRoot.innerHTML = renderWorkGrid(items);
    return;
  }

  renderNav(null);

  if (route.name === "item") {
    const item = itemsById.get(route.id);
    if (!item) {
      navigate("#/work");
      return;
    }
    const contributor = contributorForSlug(slugify(item.by));
    document.title = `${item.title} — Figma.Design`;
    viewRoot.innerHTML = renderItemDetail(item, contributor);
    archiveScroll.scrollTop = 0;
    return;
  }

  if (route.name === "contributor") {
    const contributor = contributorForSlug(route.slug);
    if (!contributor) {
      navigate("#/work");
      return;
    }
    const items = itemsForContributor(route.slug);
    document.title = `${contributor.name} — Figma.Design`;
    viewRoot.innerHTML =
      subpageBackMarkup() + renderContributorPage(contributor, items, route.slug);
    archiveScroll.scrollTop = 0;
  }
}

renderPanel(site.panel);
const navApply = document.querySelector("#nav-apply");
if (navApply && site.panel?.applyLabel) {
  navApply.textContent = site.panel.applyLabel;
}
renderNav("all");

const saved = localStorage.getItem(STORAGE_KEY);
const initialOpen = saved === null ? true : saved === "1";
setPanelOpenImmediate(initialOpen);

panelToggle.addEventListener("click", async () => {
  const isOpen = !app.classList.contains("panel-closed");
  if (isOpen) {
    await setPanelOpen(false);
    return;
  }

  await setPanelOpen(true);
});

viewRoot.addEventListener("click", (e) => {
  if (!e.target.closest("[data-back-link]")) return;
  e.preventDefault();
  navigate("#/work");
});

window.addEventListener("hashchange", renderRoute);

if (!location.hash) {
  location.replace("#/work");
} else {
  renderRoute();
}