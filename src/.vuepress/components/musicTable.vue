<script lang="ts">
import type { MusicBase, MusicScores } from "../types/music";
import type { TableColumn } from "./DataTable.vue";

export const MUSIC_SCORE_KEYS: (keyof MusicScores)[] = [
  "melody",
  "production",
  "narrative",
  "vibe",
];

export const createMusicScoreColumns = <T extends MusicBase>(): TableColumn<T>[] => [
  {
    key: "melody",
    label: "旋律",
    align: "center",
    sortable: true,
    sortType: "number",
    defaultOrder: "desc",
    sortValue: (row) => row.scores?.melody,
  },
  {
    key: "production",
    label: "制作",
    align: "center",
    sortable: true,
    sortType: "number",
    defaultOrder: "desc",
    sortValue: (row) => row.scores?.production,
  },
  {
    key: "narrative",
    label: "叙事",
    align: "center",
    sortable: true,
    sortType: "number",
    defaultOrder: "desc",
    sortValue: (row) => row.scores?.narrative,
  },
  {
    key: "vibe",
    label: "听感",
    align: "center",
    sortable: true,
    sortType: "number",
    defaultOrder: "desc",
    sortValue: (row) => row.scores?.vibe,
  },
];
</script>

<script setup lang="ts" generic="T extends MusicBase & { album?: string }">
import { useSlots } from "vue";
import DataTable from "./DataTable.vue";

defineProps<{
  columns: TableColumn<T>[];
  rows: T[];
  anchorPrefix?: string;
}>();

const slots = useSlots();

const getSlotName = (row: T): string => row.slot || row.name;
const getRowKey = (row: T): string => row.slot || row.name;
const hasNote = (row: T): boolean => Boolean(slots[getSlotName(row)]);

const isLowScore = (value: number | undefined): boolean =>
  typeof value === "number" && Number.isFinite(value) && value < 6;

const formatScore = (value: number | undefined): string =>
  typeof value === "number" && Number.isFinite(value) ? String(value) : "-";
</script>

<template>
  <DataTable
    :columns="columns"
    :rows="rows"
    :row-key="getRowKey"
    :has-detail="hasNote"
    :anchor-prefix="anchorPrefix"
  >
    <template #cell-artist="{ row }">
      {{ row.artist || "-" }}
    </template>

    <template #cell-album="{ row }">
      {{ row.album && row.album !== "-" ? row.album : "-" }}
    </template>

    <template v-for="key in MUSIC_SCORE_KEYS" :key="key" #[`cell-${key}`]="{ row }">
      <span :class="{ 'music-score-low': isLowScore(row.scores?.[key]) }">
        {{ formatScore(row.scores?.[key]) }}
      </span>
    </template>

    <template #detail="{ row }">
      <div v-if="row.tags?.length" class="music-tag-list">
        <span v-for="tag in row.tags" :key="tag" class="dt-pill dt-pill--accent">#{{ tag }}</span>
      </div>
      <slot :name="getSlotName(row)">
        <p class="music-no-note">暂无笔记</p>
      </slot>
    </template>
  </DataTable>
</template>

<style scoped>
.music-score-low {
  color: #dc2626;
  font-weight: 500;
}

[data-theme="dark"] .music-score-low {
  color: #f87171;
}

.music-tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin-bottom: 0.5rem;
}

.music-no-note {
  margin: 0;
  color: var(--vp-c-text-mute, #888);
  font-style: italic;
}
</style>
