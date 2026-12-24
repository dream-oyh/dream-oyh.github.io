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
        :class="getStatusPillClass(row.status)"
      >{{ row.status }}</span>
      <span v-else>-</span>
    </template>

    <template #cell-category="{ row }">
      <span v-if="getCategories(row).length" class="dt-pill-group">
        <span
          v-for="cat in getCategories(row)"
          :key="cat"
          class="dt-pill"
          :class="getCategoryPillClass(cat)"
        >{{ cat }}</span>
      </span>
      <span v-else>-</span>
    </template>

    <template v-for="key in scoreKeys" :key="key" #[`cell-${key}`]="{ row }">
      <span :class="{ 'game-score-low': isLowScore(row.scores?.[key]) }">
        {{ formatScore(row.scores?.[key]) }}
      </span>
    </template>

    <template #cell-average="{ row }">
      <span :class="{ 'game-score-low': isLowScore(getAverageScore(row)) }">
        {{ formatAverage(getAverageScore(row)) }}
      </span>
    </template>

    <template #detail="{ row }">
      <slot :name="getSlotName(row)">暂无评价</slot>
    </template>
  </DataTable>
</template>

<script setup lang="ts">
import { computed, useSlots } from "vue";
import { gameList } from "../data/games";
import { GAME_CATEGORIES, type Game, type GameCategory, type GameScores, type GameStatus } from "../types/game";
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
const averageKeys: (keyof GameScores)[] = ["feel", "art", "narrative"];

const CATEGORY_PILL_CLASSES = [
  "dt-pill--teal",
  "dt-pill--blue",
  "dt-pill--red",
  "dt-pill--green",
  "dt-pill--amber",
  "dt-pill--pink",
  "dt-pill--indigo",
] as const;

const getCategoryPillClass = (cat: GameCategory): string => {
  const index = GAME_CATEGORIES.indexOf(cat);
  if (index === -1) return "dt-pill--neutral";
  return CATEGORY_PILL_CLASSES[index % CATEGORY_PILL_CLASSES.length];
};

const getCategories = (row: Game): GameCategory[] => {
  if (!row.category) return [];
  return Array.isArray(row.category) ? row.category : [row.category];
};

const columns: TableColumn<Game>[] = [
  { key: "name", label: "游戏名", align: "left", sortable: false },
  {
    key: "status",
    label: "进程",
    align: "center",
    sortable: true,
    sortType: "string",
    defaultOrder: "asc",
    sortValue: (row) => row.status,
  },
  {
    key: "category",
    label: "类别",
    align: "center",
    sortable: true,
    sortType: "string",
    defaultOrder: "asc",
    sortValue: (row) => getCategories(row).join("/"),
  },
  {
    key: "feel",
    label: "手感",
    align: "center",
    sortable: true,
    sortType: "number",
    defaultOrder: "desc",
    sortValue: (row) => row.scores?.feel,
  },
  {
    key: "art",
    label: "美术",
    align: "center",
    sortable: true,
    sortType: "number",
    defaultOrder: "desc",
    sortValue: (row) => row.scores?.art,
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
    key: "average",
    label: "均分",
    align: "center",
    sortable: true,
    sortType: "number",
    defaultOrder: "desc",
    sortValue: (row) => getAverageScore(row),
  },
  {
    key: "difficulty",
    label: "难度",
    align: "center",
    sortable: true,
    sortType: "number",
    defaultOrder: "desc",
    sortValue: (row) => row.scores?.difficulty,
  },
];

const getAverageScore = (row: Game): number | null => {
  const valid = averageKeys
    .map((key) => row.scores?.[key])
    .filter((v): v is number => typeof v === "number" && Number.isFinite(v));
  if (!valid.length) return null;
  return valid.reduce((sum, v) => sum + v, 0) / valid.length;
};

const formatAverage = (value: number | null): string =>
  value === null ? "-" : value.toFixed(1);

const slots = useSlots();
const getSlotName = (row: Game): string => row.slot || row.name;
const getRowKey = (row: Game): string => row.slot || row.name;
const hasNote = (row: Game): boolean => Boolean(slots[getSlotName(row)]);

const getStatusPillClass = (status: GameStatus): string => {
  if (status === "游玩中") return "dt-pill--green";
  if (status === "已放弃") return "dt-pill--red";
  return "dt-pill--accent";
};

const isLowScore = (value: number | null | undefined): boolean =>
  typeof value === "number" && Number.isFinite(value) && value < 6;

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

<style scoped>
.game-score-low {
  color: #dc2626;
  font-weight: 500;
}

[data-theme="dark"] .game-score-low {
  color: #f87171;
}
</style>
