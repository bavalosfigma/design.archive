import { defineConfig } from "vite";

const repoName = "design.archive";

export default defineConfig(({ mode }) => {
  const forGithubPages =
    mode === "production" && process.env.GITHUB_PAGES === "true";

  return {
    root: ".",
    publicDir: "public",
    base: forGithubPages ? `/${repoName}/` : "/",
    build: {
      outDir: "dist",
    },
    server: { port: 5173 },
  };
});