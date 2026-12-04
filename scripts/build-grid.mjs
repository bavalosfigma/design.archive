import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { assignAvatars } from "./avatar-match.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = path.join(root, "public");
const sitePath = path.join(root, "content/site.json");
const titlesPath = path.join(root, "content/image-titles.json");
const portraitGenderPath = path.join(root, "content/profile-portrait-gender.json");

const IMG_EXT = new Set([".png", ".jpg", ".jpeg", ".gif", ".webp", ".avif", ".svg"]);

const names = [
  "Lucas", "Maya", "Ivy", "Amira", "Ava", "Esme", "Finn", "Sofia", "Isla", "Hugo",
  "Theo", "Chloe", "Taryn Cowart", "Maria Chimishkyan", "Gustavo Delgado", "Chelsea White",
  "Jefferson Chang", "Andy Pressman", "Nora", "Ezra", "Leo", "Priya", "Owen", "Ruby",
];

const descriptions = [
  "A quiet study in texture and contrast, built for the annual brand refresh.",
  "Reference board pulled from a late-night jam session with the design systems team.",
  "Exploring how illustration and product photography share the same grid.",
  "Merch concept that started as a whiteboard sketch and never quite left the wall.",
  "Config moment captured before the keynote lights went up.",
  "Archive find: forgotten draft that still feels sharper than the shipped version.",
  "Still life arranged for an internal critique on color and material honesty.",
  "Team field note from a week spent listening to makers in the wild.",
  "Typography test that turned into a poster nobody asked for—but everyone kept.",
  "Mood piece for a tool we wish existed: fast, tactile, and a little bit weird.",
  "Lorem ipsum dolor sit amet consectetur. Lacinia proin aliquam ut natoque.",
  "Collateral from a campaign about creative tools that feel human at every zoom level.",
  "Snapshot from the mural week: paint, plywood, and too much espresso.",
  "Industrial design nod we stole—respectfully—from a magazine cover in the lunch room.",
  "Playful character study that became the unofficial mascot for a quarter.",
];

const slugify = (s) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const pick = (arr, seed) => arr[seed % arr.length];

const titleFromFile = (file) => {
  const base = path.basename(file, path.extname(file));
  return base.replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80) || "Untitled";
};

const site = JSON.parse(fs.readFileSync(sitePath, "utf8"));
const titleOverrides = fs.existsSync(titlesPath)
  ? JSON.parse(fs.readFileSync(titlesPath, "utf8"))
  : {};

const profileDir = path.join(publicDir, "profileimages");
const profileImages = fs.existsSync(profileDir)
  ? fs
      .readdirSync(profileDir)
      .filter((f) => IMG_EXT.has(path.extname(f).toLowerCase()))
      .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }))
      .map((f) => `profileimages/${f}`)
  : [];

const portraitGender = fs.existsSync(portraitGenderPath)
  ? JSON.parse(fs.readFileSync(portraitGenderPath, "utf8"))
  : {};

const categoryFolderOrder = [
  "images_archive",
  "images_work",
  "images_team",
  "images_thoughts",
];

const folders = fs
  .readdirSync(publicDir, { withFileTypes: true })
  .filter((d) => d.isDirectory() && d.name.startsWith("images_"))
  .map((d) => d.name)
  .sort((a, b) => {
    const orderA = categoryFolderOrder.indexOf(a);
    const orderB = categoryFolderOrder.indexOf(b);
    if (orderA === -1 && orderB === -1) {
      return a.localeCompare(b, undefined, { sensitivity: "base" });
    }
    if (orderA === -1) return 1;
    if (orderB === -1) return -1;
    return orderA - orderB;
  });

const grid = [];
let index = 0;

for (const folder of folders) {
  const dir = path.join(publicDir, folder);
  const files = fs
    .readdirSync(dir)
    .filter((f) => IMG_EXT.has(path.extname(f).toLowerCase()))
    .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));

  for (const file of files) {
    const by = pick(names, index * 7 + file.length);
    grid.push({
      id: slugify(`${folder}-${file}`),
      folder,
      code: `FD ${String(index + 1).padStart(3, "0")}`,
      by,
      image: `${folder}/${file}`,
      title: titleOverrides[`${folder}/${file}`] ?? titleFromFile(file),
      description: pick(descriptions, index * 13 + folder.length),
      team: [pick(names, index + 3), pick(names, index + 11)].filter(
        (n, i, a) => a.indexOf(n) === i
      ),
    });
    index++;
  }
}

const labelFromFolder = (folder) =>
  folder
    .replace(/^images_/, "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

site.categories = [
  { slug: "all", label: "All" },
  ...folders.map((folder) => ({
    slug: folder.replace(/^images_/, ""),
    label: labelFromFolder(folder),
    folder,
  })),
];
delete site.nav;

site.grid = grid;
site.contributors = {};
for (const item of grid) {
  const key = slugify(item.by);
  if (!site.contributors[key]) {
    site.contributors[key] = {
      name: item.by,
      role: pick(["Design Director", "Designer", "Brand Designer", "Design Lead"], key.length),
      livesIn: pick(["Portland, OR", "San Francisco, CA", "New York, NY", "London, UK"], key.length),
      listening: pick(
        ["Prodigy - Firestarter", "Daft Punk - Digital Love", "Khruangbin - Time", "Solange - Cranes in the Sky"],
        key.length
      ),
      favoriteMovie: pick(
        ["Blair Witch Project", "Spirited Away", "The Social Network", "Akira"],
        key.length
      ),
    };
  }
}

if (profileImages.length && Object.keys(portraitGender).length) {
  assignAvatars(site.contributors, profileImages, portraitGender);
}

fs.writeFileSync(sitePath, JSON.stringify(site, null, 2));
console.log(`Grid: ${grid.length} items from ${folders.join(", ")}`);