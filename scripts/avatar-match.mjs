const nameGender = {
  Lucas: "m",
  Maya: "f",
  Ivy: "f",
  Amira: "f",
  Ava: "f",
  Esme: "f",
  Finn: "m",
  Sofia: "f",
  Isla: "f",
  Hugo: "m",
  Theo: "m",
  Chloe: "f",
  "Taryn Cowart": "f",
  "Maria Chimishkyan": "f",
  "Gustavo Delgado": "m",
  "Chelsea White": "f",
  "Jefferson Chang": "m",
  "Andy Pressman": "m",
  Nora: "f",
  Ezra: "m",
  Leo: "m",
  Priya: "f",
  Owen: "m",
  Ruby: "f",
};

export const slugSeed = (slug) => [...slug].reduce((n, c) => n + c.charCodeAt(0), 0);

export function genderForName(name) {
  return nameGender[name];
}

/** Pick a portrait path matching the name's gender; each path used at most once. */
export function assignAvatars(contributors, profileImages, portraitGender) {
  const used = new Set();
  const byGender = { f: [], m: [] };
  const fallback = [];

  for (const path of profileImages) {
    const g = portraitGender[path];
    if (g === "f" || g === "m") byGender[g].push(path);
    else if (g !== null) fallback.push(path);
  }

  for (const g of ["f", "m"]) {
    byGender[g].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
  }
  fallback.sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));

  const slugs = Object.keys(contributors).sort();
  for (const slug of slugs) {
    const contributor = contributors[slug];
    const want = genderForName(contributor.name);
    let pool =
      want === "f" || want === "m"
        ? byGender[want].filter((p) => !used.has(p))
        : [];
    if (!pool.length) {
      pool = [...byGender.f, ...byGender.m, ...fallback].filter((p) => !used.has(p));
    }
    if (!pool.length) continue;

    const pick = pool[slugSeed(slug) % pool.length];
    used.add(pick);
    contributor.avatar = pick;
  }
}