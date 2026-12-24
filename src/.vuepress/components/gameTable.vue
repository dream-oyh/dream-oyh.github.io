<template>
  <table class="game-table">
    <thead>
      <tr>
        <th
          v-for="col in columns"
          :key="col.key"
          :class="[
            col.align === 'left' ? 'is-left' : 'is-center',
            { 'sortable-th': col.sortable, 'is-active': col.sortable && sortKey === col.key },
          ]"
          :aria-sort="col.sortable ? getAriaSort(col.key) : undefined"
          @click="col.sortable && toggleSort(col)"
        >
          {{ col.label }}<span v-if="col.sortable" class="sort-indicator" aria-hidden="true">{{ getSortIcon(col.key) }}</span>
        </th>
      </tr>
    </thead>

    <tbody>
      <template v-for="row in sortedRows" :key="getRowKey(row)">
        <tr
          :class="{ 'has-note': hasNote(row), 'is-expanded': isExpanded(row) }"
          @click="toggleRow(row)"
        >
          <td class="is-left game-name">{{ row.name }}</td>
          <td class="cell-tag">
            <span
              v-if="row.status"
              class="game-tag"
              :class="row.status === '游玩中' ? 'tag-playing' : 'tag-done'"
            >{{ row.status }}</span>
            <span v-else>-</span>
          </td>
          <td class="cell-tag">
            <span v-if="getCategories(row).length" class="tag-group">
              <span
                v-for="cat in getCategories(row)"
                :key="cat"
                class="game-tag tag-category"
              >{{ cat }}</span>
            </span>
            <span v-else>-</span>
          </td>
          <td class="cell-score">{{ formatScore(row.scores?.feel) }}</td>
          <td class="cell-score">{{ formatScore(row.scores?.art) }}</td>
          <td class="cell-score">{{ formatScore(row.scores?.narrative) }}</td>
          <td class="cell-score">{{ formatScore(row.scores?.difficulty) }}</td>
        </tr>

        <tr v-if="isExpanded(row)" class="detail-row">
          <td :colspan="columns.length" class="detail-cell">
            <slot :name="getSlotName(row)">暂无评价</slot>
          </td>
        </tr>
      </template>
    </tbody>
  </table>
</template>

<script setup lang="ts">
import { computed, ref, useSlots } from "vue";
import { gameList } from "../data/games";
import type { Game, GameCategory, GameScores, GameStatus } from "../types/game";

type ScoreKey = keyof GameScores;
type SortKey = "status" | "category" | ScoreKey;
type SortOrder = "asc" | "desc" | null;

interface ColumnDef {
  key: "name" | SortKey;
  label: string;
  align: "left" | "center";
  sortable: boolean;
  defaultOrder?: "asc" | "desc";
}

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

const columns: ColumnDef[] = [
  { key: "name", label: "游戏名", align: "left", sortable: false },
  { key: "status", label: "进程", align: "center", sortable: true, defaultOrder: "asc" },
  { key: "category", label: "类别", align: "center", sortable: true, defaultOrder: "asc" },
  { key: "feel", label: "操作手感", align: "center", sortable: true, defaultOrder: "desc" },
  { key: "art", label: "美术", align: "center", sortable: true, defaultOrder: "desc" },
  { key: "narrative", label: "叙事", align: "center", sortable: true, defaultOrder: "desc" },
  { key: "difficulty", label: "难度", align: "center", sortable: true, defaultOrder: "desc" },
];

const getCategories = (row: Game): GameCategory[] => {
  if (!row.category) return [];
  return Array.isArray(row.category) ? row.category : [row.category];
};

const slots = useSlots();
const sortKey = ref<SortKey | null>(null);
const sortOrder = ref<SortOrder>(null);
const expandedKeys = ref<Set<string>>(new Set());

const getSlotName = (row: Game): string => row.slot || row.name;
const getRowKey = (row: Game): string => row.slot || row.name;
const hasNote = (row: Game): boolean => Boolean(slots[getSlotName(row)]);

const isExpanded = (row: Game): boolean => expandedKeys.value.has(getRowKey(row));

const toggleRow = (row: Game): void => {
  if (!hasNote(row)) return;
  const key = getRowKey(row);
  const next = new Set(expandedKeys.value);
  if (next.has(key)) {
    next.delete(key);
  } else {
    next.add(key);
  }
  expandedKeys.value = next;
};

const toggleSort = (col: ColumnDef): void => {
  if (!col.sortable || col.key === "name" || !col.defaultOrder) return;
  if (sortKey.value !== col.key) {
    sortKey.value = col.key;
    sortOrder.value = col.defaultOrder;
    return;
  }
  const opposite: "asc" | "desc" = col.defaultOrder === "desc" ? "asc" : "desc";
  if (sortOrder.value === col.defaultOrder) {
    sortOrder.value = opposite;
  } else if (sortOrder.value === opposite) {
    sortKey.value = null;
    sortOrder.value = null;
  } else {
    sortOrder.value = col.defaultOrder;
  }
};

const getSortIcon = (key: ColumnDef["key"]): string => {
  if (sortKey.value !== key || !sortOrder.value) return "↕";
  return sortOrder.value === "asc" ? "↑" : "↓";
};

const getAriaSort = (key: ColumnDef["key"]): "ascending" | "descending" | "none" => {
  if (sortKey.value !== key || !sortOrder.value) return "none";
  return sortOrder.value === "asc" ? "ascending" : "descending";
};

const formatScore = (value: number | undefined): string =>
  typeof value === "number" && Number.isFinite(value) ? String(value) : "-";

const filteredRows = computed<Game[]>(() =>
  props.games.filter((g) => {
    if (props.category && !getCategories(g).includes(props.category)) return false;
    if (props.status && g.status !== props.status) return false;
    return true;
  }),
);

const sortedRows = computed<Game[]>(() => {
  const rows = [...filteredRows.value];
  const key = sortKey.value;
  const order = sortOrder.value;
  if (!key || !order) return rows;

  const dir = order === "asc" ? 1 : -1;

  return rows.sort((a, b) => {
    if (key === "status" || key === "category") {
      const sa = key === "status" ? a.status ?? "" : getCategories(a).join("/");
      const sb = key === "status" ? b.status ?? "" : getCategories(b).join("/");
      if (!sa && !sb) return 0;
      if (!sa) return 1;
      if (!sb) return -1;
      return sa.localeCompare(sb, "zh-CN") * dir;
    }

    const va = a.scores?.[key];
    const vb = b.scores?.[key];
    const aValid = typeof va === "number" && Number.isFinite(va);
    const bValid = typeof vb === "number" && Number.isFinite(vb);

    // Unscored ("-") entries always sink to the bottom regardless of sort direction
    if (!aValid && !bValid) return 0;
    if (!aValid) return 1;
    if (!bValid) return -1;

    return (va - vb) * dir;
  });
});
</script>

<style scoped>
/* 仅保留排序、主题色高亮与数字居中样式，外观沿用主题原生 Markdown 表格 */
.is-left {
  text-align: left;
}

.is-center,
.cell-score {
  text-align: center !important;
}

.cell-score {
  font-variant-numeric: tabular-nums;
}

.sortable-th {
  cursor: pointer;
  user-select: none;
  white-space: nowrap;
}

.sortable-th.is-active {
  color: var(--vp-c-accent, inherit);
}

.sort-indicator {
  margin-left: 0.25rem;
  font-size: 0.8em;
  opacity: 0.55;
}

.sortable-th.is-active .sort-indicator {
  opacity: 1;
}

.has-note {
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.has-note .game-name {
  color: var(--vp-c-accent);
}

.has-note:hover,
.has-note.is-expanded {
  background-color: var(--vp-c-accent-soft, rgba(138, 86, 216, 0.1));
}

.has-note:hover td {
  color: var(--vp-c-accent);
}

.cell-tag {
  text-align: center !important;
  white-space: nowrap;
}

.tag-group {
  display: inline-flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.25rem;
}

.game-tag {
  display: inline-block;
  padding: 0.1rem 0.45rem;
  border-radius: 999px;
  font-size: 0.72rem;
  line-height: 1.4;
  font-weight: 500;
  white-space: nowrap;
}

.tag-playing {
  background: rgba(34, 197, 94, 0.14);
  color: #15803d;
}

[data-theme="dark"] .tag-playing {
  background: rgba(74, 222, 128, 0.16);
  color: #4ade80;
}

.tag-done {
  background: var(--vp-c-accent-soft, rgba(138, 86, 216, 0.12));
  color: var(--vp-c-accent);
}

.tag-category {
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-subtle, var(--vp-c-text));
  border: 1px solid var(--vp-c-border);
}

.detail-cell {
  text-align: left;
}

.detail-cell :deep(p:first-child),
.detail-cell :deep(ul:first-child),
.detail-cell :deep(ol:first-child) {
  margin-top: 0;
}

.detail-cell :deep(p:last-child),
.detail-cell :deep(ul:last-child),
.detail-cell :deep(ol:last-child) {
  margin-bottom: 0;
}
</style>
