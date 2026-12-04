import { firstName } from "./names.js";
import { publicUrl } from "./public-url.js";
import { slugify } from "./slug.js";

export function subpageBackMarkup() {
  return `<button type="button" class="back-link" data-back-link>← Back</button>`;
}

export function gridItemMarkup(item, { highlightContributor } = {}) {
  const personSlug = slugify(item.by);
  const byLabel = firstName(item.by);
  const byLine =
    highlightContributor === personSlug
      ? `<span class="grid-item__by-name">${byLabel}</span>`
      : `<a class="grid-item__by-link" href="#/c/${personSlug}">${byLabel}</a>`;

  return `
    <article class="grid-item" data-item-id="${item.id}">
      <a class="grid-item__media" href="#/i/${item.id}">
        <img src="${publicUrl(item.image)}" alt="${item.title}" loading="lazy" />
      </a>
      <p class="grid-item__title">${item.title}</p>
      <p class="grid-item__by">Submitted by ${byLine}</p>
    </article>
  `;
}

export function renderWorkGrid(items) {
  return `
    <div class="archive__grid" aria-label="Work archive">
      ${items.map((item) => gridItemMarkup(item)).join("")}
    </div>
  `;
}

export function renderItemDetail(item, contributor) {
  const personSlug = slugify(item.by);
  const team =
    item.team && item.team.length
      ? `Team: ${item.team.join(", ")}`
      : "";

  return `
    <article class="item-detail">
      <header class="item-detail__header">
        <div class="item-detail__lead">
          ${subpageBackMarkup()}
          <p class="item-detail__title">${item.title}</p>
          <div class="item-detail__credits">
            <p class="item-detail__submitted">
              Submitted by
              <a href="#/c/${personSlug}">${firstName(contributor?.name ?? item.by)}</a>
            </p>
            ${team ? `<p class="item-detail__team">${team}</p>` : ""}
          </div>
          <p class="item-detail__description">${item.description}</p>
        </div>
        <div class="item-detail__image">
          <img src="${publicUrl(item.image)}" alt="${item.title}" />
        </div>
      </header>
    </article>
  `;
}

export function renderContributorPage(contributor, items, slug) {
  const avatar = contributor.avatar
    ? `<img class="contributor__avatar" src="${publicUrl(contributor.avatar)}" alt="" />`
    : `<div class="contributor__avatar contributor__avatar--placeholder" aria-hidden="true">${contributor.name.charAt(0)}</div>`;

  return `
    <article class="contributor">
      <header class="contributor__header">
        <div class="contributor__profile">
          ${avatar}
          <div class="contributor__identity">
            <p class="contributor__name">${contributor.name}</p>
            <p class="contributor__role">${contributor.role}</p>
          </div>
        </div>
        <div class="contributor__facts">
          <div class="contributor__fact">
            <p class="contributor__fact-label">Lives in</p>
            <p class="contributor__fact-value">${contributor.livesIn}</p>
          </div>
          <div class="contributor__fact">
            <p class="contributor__fact-label">Currently Listening</p>
            <p class="contributor__fact-value">${contributor.listening}</p>
          </div>
          <div class="contributor__fact">
            <p class="contributor__fact-label">Favorite Movie</p>
            <p class="contributor__fact-value">${contributor.favoriteMovie}</p>
          </div>
        </div>
      </header>
      <section class="contributor__mentions">
        <h2 class="contributor__mentions-title">Uploaded</h2>
        <div class="archive__grid" aria-label="${contributor.name} uploads">
          ${items.map((item) => gridItemMarkup(item, { highlightContributor: slug })).join("")}
        </div>
      </section>
    </article>
  `;
}