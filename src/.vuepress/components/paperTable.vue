<template>
  <DataTable
    :columns="columns"
    :rows="paperList"
    :row-key="getRowKey"
    :has-detail="hasNote"
    anchor-prefix="paper"
  >
    <template #cell-tags="{ row }">
      <span v-if="row.tags?.length" class="dt-pill-group">
        <span v-for="tag in row.tags" :key="tag" class="dt-pill dt-pill--accent">{{ tag }}</span>
      </span>
      <span v-else>-</span>
    </template>

    <template #cell-date="{ row }">
      {{ row.date || "-" }}
    </template>

    <template #cell-summary="{ row }">
      <span class="paper-summary">{{ row.summary || "-" }}</span>
    </template>

    <template #cell-url="{ row }">
      <a
        v-if="row.url"
        class="paper-src-link"
        :href="row.url"
        target="_blank"
        rel="noopener noreferrer"
        @click.stop
      >src</a>
      <span v-else>-</span>
    </template>

    <template #detail="{ row }">
      <div class="paper-note">
        <p v-if="row.fullTitle" class="paper-full-title">{{ row.fullTitle }}</p>
        <div class="paper-note-body">
          <slot :name="getSlotName(row)">
            <p class="paper-no-note">暂无笔记</p>
          </slot>
        </div>
      </div>
    </template>
  </DataTable>
</template>

<script setup lang="ts">
import { useSlots } from "vue";
import { paperList } from "../data/papers";
import type { Paper } from "../types/paper";
import DataTable, { type TableColumn } from "./DataTable.vue";

const columns: TableColumn<Paper>[] = [
  { key: "name", label: "简称", align: "left", sortable: false },
  {
    key: "tags",
    label: "方向/类别",
    align: "center",
    sortable: false,
  },
  {
    key: "date",
    label: "年月",
    align: "center",
    sortable: true,
    sortType: "date",
    defaultOrder: "desc",
    sortValue: (row) => row.date,
  },
  {
    key: "summary",
    label: "一句话总结",
    align: "left",
    sortable: false,
  },
  {
    key: "url",
    label: "链接",
    align: "center",
    sortable: false,
  },
];

const slots = useSlots();
const getSlotName = (row: Paper): string => row.slot || row.name;
const getRowKey = (row: Paper): string => row.slot || row.name;
const hasNote = (row: Paper): boolean => Boolean(slots[getSlotName(row)] || row.fullTitle);
</script>

<style scoped>
.paper-summary {
  color: var(--vp-c-text-subtle, var(--vp-c-text));
}

.paper-src-link {
  color: var(--vp-c-accent);
  font-weight: 500;
  text-decoration: none;
}

.paper-src-link:hover {
  text-decoration: underline;
}

.paper-note {
  padding: 0.25rem 0;
}

.paper-full-title {
  margin: 0 0 0.75rem !important;
  padding-bottom: 0.5rem;
  border-bottom: 1px dashed var(--vp-c-border);
  font-size: 0.92rem;
  font-weight: 600;
  color: var(--vp-c-text);
  line-height: 1.45;
}

.paper-no-note {
  margin: 0;
  color: var(--vp-c-text-mute, #888);
  font-style: italic;
}
</style>
