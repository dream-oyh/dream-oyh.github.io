import { defineUserConfig } from "vuepress";
import theme from "./theme.js";
import { recentUpdatesPlugin } from "./plugins/recentUpdates.js";

export default defineUserConfig({
  base: "/",

  lang: "zh-CN",
  title: "Forrest blog",
  description: "穿梭于大千世界的普通人",

  pagePatterns: [
    "**/*.md",
    "!.vuepress",
    "!node_modules",
    "!study/Paper/sim/**/*.md",
  ],

  theme,

  plugins: [recentUpdatesPlugin()],

  // 和 PWA 一起启用
  // shouldPrefetch: false,
});
