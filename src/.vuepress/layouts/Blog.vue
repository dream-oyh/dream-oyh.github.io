<template>
  <Blog>
    <template #heroAfter>
      <div v-if="isHome" class="home-recent-updates">
        <RecentUpdates :limit="5" />
      </div>
    </template>

    <template #articleExcerpt="{ excerpt }">
      <p v-if="toPlainExcerpt(excerpt)" class="vp-article-excerpt-plain">
        {{ toPlainExcerpt(excerpt) }}
      </p>
    </template>
  </Blog>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { usePageFrontmatter } from "vuepress/client";
import { Blog } from "vuepress-theme-hope/blog";
import RecentUpdates from "../components/RecentUpdates.vue";

const frontmatter = usePageFrontmatter();
const isHome = computed(() => frontmatter.value.home === true);

const decodeEntities = (text: string): string =>
  text
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");

const toPlainExcerpt = (rawHtml: unknown): string => {
  if (typeof rawHtml !== "string" || !rawHtml.trim()) return "";

  const cleaned = rawHtml
    // 保留 switText 的主文本，避免名词丢失
    .replace(/<swittext\b[^>]*?text1=["']([^"']*)["'][^>]*>(?:<\/swittext>)?/gi, "$1")
    // 剥离图表、公式、代码块、表格等大块元素，防止出现乱码或碎片
    .replace(/<(figure|table|pre|svg|math|style|script)\b[\s\S]*?<\/\1>/gi, " ")
    // 去掉其余 HTML 标签与自定义组件标签
    .replace(/<[^>]+>/g, " ");

  return decodeEntities(cleaned).replace(/\s+/g, " ").trim();
};
</script>

<style>
.vp-blog-home {
  position: relative;
}

.home-recent-updates {
  position: absolute;
  top: calc(var(--navbar-height) + 24px);
  left: 24px;
  z-index: 3;
}

.vp-article-excerpt-plain {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  overflow: hidden;
  margin: 0.55rem 0 0.75rem;
  font-size: 0.92rem;
  line-height: 1.65;
  color: var(--vp-c-text-subtle, var(--vp-c-text));
}

@media (max-width: 1100px) {
  .home-recent-updates {
    display: none;
  }
}
</style>
