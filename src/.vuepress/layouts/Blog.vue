<template>
  <Blog>
    <template #heroAfter>
      <div v-if="isHome" class="home-recent-updates">
        <RecentUpdates :limit="5" />
      </div>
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

@media (max-width: 1100px) {
  .home-recent-updates {
    display: none;
  }
}
</style>
