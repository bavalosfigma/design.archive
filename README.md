# Figma.Design archive

Simple static site: intro + work grid on an **8-column** layout. **≥1600px:** panel **3** cols, grid **5** cols. **&lt;1600px:** **4** + **4** (50/50). Closing the panel expands the grid to **8** columns full width.

## Run locally

```bash
npm install
npm run dev
```

## Navigation

Hash routes (right pane only; left intro panel stays put):

| URL | View |
|-----|------|
| `#/work` | All items |
| `#/work/archive` | Filter by folder (e.g. `images_archive`) |
| `#/i/{id}` | Item detail (click a grid image) |
| `#/c/{slug}` | Contributor profile + their mentions (click “Submitted by …”) |

Flow: **grid → contributor → item detail** (and back via **← Back** or the browser).

## Edit content

All copy and grid entries live in **`content/site.json`**:

- `panel` — hero title, intro text, `history` (year, image, description, optional alt), alumni names, widgets
- `categories` — **All** plus one entry per `public/images_*` folder (`slug`, `label`, `folder`)
- `grid` — built from every image in `public/images_*` folders (sorted by folder name, then filename). Each item: `id`, `folder`, `code`, `by`, `image` (path under `public/`), `title`, `description`, `team`
- `contributors` — optional profile overrides keyed by slug (e.g. `lucas`, `taryn-cowart`): `name`, `role`, `livesIn`, `listening`, `favoriteMovie`, `avatar` (path under `public/`, e.g. `profileimages/…`)

## Edit design / layout

| File | Purpose |
|------|---------|
| `css/tokens.css` | Colors, fonts, spacing, grid column counts |
| `css/layout.css` | Page layout, grid, nav, panel toggle |
| `css/panel.css` | Left panel blocks |

Panel: first nav control — **About** (opens intro) or **Close** (with ← icon) when open. Preference saved in `localStorage`.

- Panel open → `--grid-cols-split` (**4** columns under 1600px, **5** at 1600px+; panel **4** or **3** layout columns)
- Panel closed → `--grid-cols-full` (default **8** columns across the viewport)