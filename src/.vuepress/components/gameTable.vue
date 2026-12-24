<template>
  <DataTable
    :columns="columns"
    :rows="filteredRows"
    :row-key="getRowKey"
    :has-detail="hasNote"
  >
    <template #cell-status="{ row }">
      <span
        v-if="row.status"
        class="dt-pill"
        :class="row.status === '游玩中' ? 'dt-pill--green' : 'dt-pill--accent'"
      >{{ row.status }}</span>
      <span v-else>-</span>
    </template>

    <template #cell-category="{ row }">
      <span v-if="getCategories(row).length" class="dt-pill-group">
        <span v-for="cat in getCategories(row)" :key="cat" class="dt-pill dt-pill--neutral">{{ cat }}</span>
      </span>
      <span v-else>-</span>
    </template>

    <template v-for="key in scoreKeys" :key="key" #[`cell-${key}`]="{ row }">
      {{ formatScore(row.scores?.[key]) }}
    </template>

    <template #detail="{ row }">
      <slot :name="getSlotName(row)">暂无评价</slot>
    </template>
  </DataTable>
</template>

<script setup lang="ts">
import { computed, useSlots } from "vue";
import { gameList } from "../data/games";
import type { Game, GameCategory, GameScores, GameStatus } from "../types/game";
import DataTable, { type TableColumn } from "./DataTable.vue";

const props = withDefaults(
  defineProps<{
    games?: Game[];
    category?: GameCategory;
    status?: GameStatus;
  }>(),
  {
    games: () => gameList,
    category: undefined,
    status: undefined,
  },
);

const scoreKeys: (keyof GameScores)[] = ["feel", "art", "narrative", "difficulty"];

const getCategories = (row: Game): GameCategory[] => {
  if (!row.category) return [];
  return Array.isArray(row.category) ? row.category : [row.category];
};

const columns: TableColumn<Game>[] = [
  { key: "name", label: "游戏名", align: "left", sortable: false, width: "22%" },
  {
    key: "status",
    label: "进程",
    align: "center",
    sortable: true,
    sortType: "string",
    defaultOrder: "asc",
    width: "12%",
    sortValue: (row) => row.status,
  },
  {
    key: "category",
    label: "类别",
    align: "center",
    sortable: true,
    sortType: "string",
    defaultOrder: "asc",
    width: "16%",
    sortValue: (row) => getCategories(row).join("/"),
  },
  {
    key: "feel",
    label: "操作手感",
    align: "center",
    sortable: true,
    sortType: "number",
    defaultOrder: "desc",
    width: "14%",
    sortValue: (row) => row.scores?.feel,
  },
  {
    key: "art",
    label: "美术",
    align: "center",
    sortable: true,
    sortType: "number",
    defaultOrder: "desc",
    width: "12%",
    sortValue: (row) => row.scores?.art,
  },
  {
    key: "narrative",
    label: "叙事",
    align: "center",
    sortable: true,
    sortType: "number",
    defaultOrder: "desc",
    width: "12%",
    sortValue: (row) => row.scores?.narrative,
  },
  {
    key: "difficulty",
    label: "难度",
    align: "center",
    sortable: true,
    sortType: "number",
    defaultOrder: "desc",
    width: "12%",
    sortValue: (row) => row.scores?.difficulty,
  },
];

const slots = useSlots();
const getSlotName = (row: Game): string => row.slot || row.name;
const getRowKey = (row: Game): string => row.slot || row.name;
const hasNote = (row: Game): boolean => Boolean(slots[getSlotName(row)]);

const formatScore = (value: number | undefined): string =>
  typeof value === "number" && Number.isFinite(value) ? String(value) : "-";

const filteredRows = computed<Game[]>(() =>
  props.games.filter((g) => {
    if (props.category && !getCategories(g).includes(props.category)) return false;
    if (props.status && g.status !== props.status) return false;
    return true;
  }),
);
</script>
