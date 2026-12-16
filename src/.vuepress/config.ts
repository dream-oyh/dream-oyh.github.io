import { defineUserConfig } from "vuepress";
import theme from "./theme.js";

export default defineUserConfig({
  base: "/",

  lang: "zh-CN",
  title: "Forrest blog",
  description: "穿梭于大千世界的普通人",
·
  theme,

  // 和 PWA 一起启用
  // shouldPrefetch: false,
});
