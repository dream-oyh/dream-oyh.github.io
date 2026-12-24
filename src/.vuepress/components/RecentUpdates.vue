<template>
  <aside class="recent-updates-card" aria-label="最近更新">
    <div class="recent-updates-header">
      <span class="recent-updates-heading">最近更新</span>
      <RouteLink class="recent-updates-more" to="/timeline/">更多 ›</RouteLink>
    </div>

    <ul v-if="items.length" class="recent-updates-list">
      <li v-for="item in items" :key="item.path" class="recent-updates-item">
        <RouteLink class="recent-updates-link" :to="item.path" :title="item.title">
          <span class="recent-updates-icon-wrap" aria-hidden="true">
            <VPIcon :icon="item.icon || fallbackIcon" />
          </span>
          <span class="recent-updates-title">{{ item.title }}</span>
          <time class="recent-updates-date" :datetime="item.date">{{ item.date }}</time>
        </RouteLink>
      </li>
    </ul>

    <p v-else class="recent-updates-empty">暂无更新记录</p>
  </aside>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { RouteLink } from "vuepress/client";
import { recentUpdates } from "@temp/recent-updates";

interface RecentUpdateItem {
  title: string;
  path: string;
  icon: string;
  date: string;
  timestamp: number;
}

const props = withDefaults(
  defineProps<{
    limit?: number;
    fallbackIcon?: string;
  }>(),
  {
    limit: 5,
    fallbackIcon: "diary",
  },
);

const items = computed<RecentUpdateItem[]>(() =>
  (recentUpdates as RecentUpdateItem[]).slice(0, props.limit),
);
</script>

<style scoped>
.recent-updates-card {
  width: min(340px, calc(100vw - 48px));
  padding: 14px 18px 8px;
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.24);
  background: rgba(15, 23, 42, 0.34);
  box-shadow:
    0 12px 32px rgba(0, 0, 0, 0.2),
    inset 0 1px 0 rgba(255, 255, 255, 0.18);
  backdrop-filter: blur(14px) saturate(140%);
  -webkit-backdrop-filter: blur(14px) saturate(140%);
  color: rgba(255, 255, 255, 0.94);
  box-sizing: border-box;
  font-family: var(--vp-font, inherit);
}

[data-theme="dark"] .recent-updates-card {
  background: rgba(10, 15, 28, 0.48);
  border-color: rgba(255, 255, 255, 0.18);
}

.recent-updates-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 10px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.22);
}

.recent-updates-heading {
  font-size: 0.98rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: rgba(255, 255, 255, 0.95);
}

.recent-updates-more {
  font-size: 0.8rem;
  color: rgba(255, 255, 255, 0.72);
  text-decoration: none;
  transition: color 0.2s ease;
}

.recent-updates-more:hover {
  color: #ffffff;
}

.recent-updates-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.recent-updates-item + .recent-updates-item {
  border-top: 1px solid rgba(255, 255, 255, 0.14);
}

.recent-updates-link {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 11px 6px;
  margin: 0 -6px;
  border-radius: 8px;
  color: inherit;
  text-decoration: none;
  transition: background-color 0.2s ease, transform 0.2s ease;
}

.recent-updates-link:hover {
  background: rgba(255, 255, 255, 0.12);
  transform: translateX(2px);
}

.recent-updates-icon-wrap {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  flex-shrink: 0;
  font-size: 0.95rem;
  color: rgba(255, 255, 255, 0.84);
}

.recent-updates-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.92rem;
  line-height: 1.4;
  color: rgba(255, 255, 255, 0.95);
}

.recent-updates-date {
  flex-shrink: 0;
  font-size: 0.82rem;
  font-variant-numeric: tabular-nums;
  color: rgba(255, 255, 255, 0.72);
}

.recent-updates-empty {
  margin: 12px 0;
  font-size: 0.88rem;
  color: rgba(255, 255, 255, 0.72);
  text-align: center;
}
</style>
