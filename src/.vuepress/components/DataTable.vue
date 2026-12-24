<script lang="ts">
export type SortOrder = "asc" | "desc" | null;
export type SortType = "number" | "string" | "date";

export interface TableColumn<T = any> {
  key: string;
  label: string;
  align?: "left" | "center";
  sortable?: boolean;
  sortType?: SortType;
  defaultOrder?: "asc" | "desc";
  /** Return the raw value used for sorting (null/undefined/"" always sinks to bottom) */
  sortValue?: (row: T) => number | string | null | undefined;
  /** Optional fixed column width (e.g. "28%" or "90px") used with table-layout: fixed */
  width?: string;
  /** Optional cell class for custom alignment/wrapping */
  cellClass?: string;
}
</script>

<script setup lang="ts" generic="T">
import { computed, ref } from "vue";

const props = withDefaults(
  defineProps<{
    columns: TableColumn<T>[];
    rows: T[];
    rowKey: (row: T) => string;
    hasDetail?: (row: T) => boolean;
    /** Name column class for accent highlight on expandable rows */
    primaryColumnKey?: string;
  }>(),
  {
    hasDetail: () => false,
    primaryColumnKey: undefined,
  },
);

const sortKey = ref<string | null>(null);
const sortOrder = ref<SortOrder>(null);
const expandedKeys = ref<Set<string>>(new Set());

const primaryKey = computed<string>(() => props.primaryColumnKey ?? props.columns[0]?.key ?? "");

const isRowExpandable = (row: T): boolean => props.hasDetail(row);
const isExpanded = (row: T): boolean => expandedKeys.value.has(props.rowKey(row));

const toggleRow = (row: T): void => {
  if (!isRowExpandable(row)) return;
  const key = props.rowKey(row);
  const next = new Set(expandedKeys.value);
  if (next.has(key)) {
    next.delete(key);
  } else {
    next.add(key);
  }
  expandedKeys.value = next;
};

const toggleSort = (col: TableColumn<T>): void => {
  if (!col.sortable) return;
  const firstOrder: "asc" | "desc" = col.defaultOrder ?? (col.sortType === "number" ? "desc" : "asc");
  const opposite: "asc" | "desc" = firstOrder === "desc" ? "asc" : "desc";

  if (sortKey.value !== col.key) {
    sortKey.value = col.key;
    sortOrder.value = firstOrder;
    return;
  }

  if (sortOrder.value === firstOrder) {
    sortOrder.value = opposite;
  } else if (sortOrder.value === opposite) {
    sortKey.value = null;
    sortOrder.value = null;
  } else {
    sortOrder.value = firstOrder;
  }
};

const getSortIcon = (key: string): string => {
  if (sortKey.value !== key || !sortOrder.value) return "↕";
  return sortOrder.value === "asc" ? "↑" : "↓";
};

const getAriaSort = (key: string): "ascending" | "descending" | "none" => {
  if (sortKey.value !== key || !sortOrder.value) return "none";
  return sortOrder.value === "asc" ? "ascending" : "descending";
};

const getRawCellValue = (row: T, key: string): unknown =>
  (row as Record<string, unknown>)[key];

const isEmptyValue = (val: unknown): boolean => {
  if (val === null || val === undefined || val === "") return true;
  if (typeof val === "number") return !Number.isFinite(val);
  return false;
};

const sortedRows = computed<T[]>(() => {
  const list = [...props.rows];
  const key = sortKey.value;
  const order = sortOrder.value;
  if (!key || !order) return list;

  const col = props.columns.find((c) => c.key === key);
  if (!col) return list;

  const dir = order === "asc" ? 1 : -1;
  const sortType = col.sortType ?? "string";

  return list.sort((a, b) => {
    const va = col.sortValue ? col.sortValue(a) : getRawCellValue(a, key);
    const vb = col.sortValue ? col.sortValue(b) : getRawCellValue(b, key);
    const aEmpty = isEmptyValue(va);
    const bEmpty = isEmptyValue(vb);

    if (aEmpty && bEmpty) return 0;
    if (aEmpty) return 1;
    if (bEmpty) return -1;

    if (sortType === "number") {
      return (Number(va) - Number(vb)) * dir;
    }
    if (sortType === "date") {
      return String(va).localeCompare(String(vb)) * dir;
    }
    return String(va).localeCompare(String(vb), "zh-CN") * dir;
  });
});

const formatFallback = (value: unknown): string =>
  isEmptyValue(value) ? "-" : String(value);
</script>

<template>
  <div class="dt-scroll">
    <table class="dt-table">
      <colgroup>
        <col v-for="col in columns" :key="col.key" :style="col.width ? { width: col.width } : undefined" />
      </colgroup>

      <thead>
        <tr>
          <th
            v-for="col in columns"
            :key="col.key"
            :class="[
              col.align === 'center' ? 'dt-center' : 'dt-left',
              { 'dt-sortable': col.sortable, 'dt-active': col.sortable && sortKey === col.key },
            ]"
            :aria-sort="col.sortable ? getAriaSort(col.key) : undefined"
            @click="col.sortable && toggleSort(col)"
          >
            {{ col.label }}<span v-if="col.sortable" class="dt-sort-icon" aria-hidden="true">{{ getSortIcon(col.key) }}</span>
          </th>
        </tr>
      </thead>

      <tbody>
        <template v-for="row in sortedRows" :key="rowKey(row)">
          <tr
            :class="{ 'dt-has-detail': isRowExpandable(row), 'dt-expanded': isExpanded(row) }"
            @click="toggleRow(row)"
          >
            <td
              v-for="col in columns"
              :key="col.key"
              :class="[
                col.align === 'center' ? 'dt-center' : 'dt-left',
                col.sortType === 'number' || col.sortType === 'date' ? 'dt-tabular' : '',
                col.key === primaryKey ? 'dt-primary-cell' : '',
                col.cellClass ?? '',
              ]"
            >
              <slot :name="`cell-${col.key}`" :row="row" :value="getRawCellValue(row, col.key)">
                {{ formatFallback(getRawCellValue(row, col.key)) }}
              </slot>
            </td>
          </tr>

          <tr v-if="isExpanded(row)" class="dt-detail-row">
            <td :colspan="columns.length" class="dt-detail-cell">
              <slot name="detail" :row="row" />
            </td>
          </tr>
        </template>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
/* 外观完全沿用主题原生 Markdown 表格，仅保留固定列宽、排序、主题色高亮与对齐规则 */
.dt-scroll {
  overflow-x: auto;
  margin: 1rem 0;
}

.dt-table {
  display: table;
  width: 100%;
  min-width: 560px;
  margin: 0;
  table-layout: fixed;
}

.dt-left {
  text-align: left !important;
}

.dt-center {
  text-align: center !important;
}

.dt-tabular {
  font-variant-numeric: tabular-nums;
}

.dt-sortable {
  cursor: pointer;
  user-select: none;
  white-space: nowrap;
}

.dt-sortable.dt-active {
  color: var(--vp-c-accent, inherit);
}

.dt-sort-icon {
  margin-left: 0.25rem;
  font-size: 0.8em;
  opacity: 0.55;
}

.dt-sortable.dt-active .dt-sort-icon {
  opacity: 1;
}

.dt-has-detail {
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.dt-has-detail .dt-primary-cell {
  color: var(--vp-c-accent);
}

.dt-has-detail:hover,
.dt-has-detail.dt-expanded {
  background-color: var(--vp-c-accent-soft, rgba(138, 86, 216, 0.1));
}

.dt-has-detail:hover td {
  color: var(--vp-c-accent);
}

.dt-detail-cell {
  text-align: left !important;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.dt-detail-cell :deep(p:first-child),
.dt-detail-cell :deep(ul:first-child),
.dt-detail-cell :deep(ol:first-child) {
  margin-top: 0;
}

.dt-detail-cell :deep(p:last-child),
.dt-detail-cell :deep(ul:last-child),
.dt-detail-cell :deep(ol:last-child) {
  margin-bottom: 0;
}
</style>

<style>
/* 供派生表格组件共用的紧凑胶囊标签样式 */
.dt-pill-group {
  display: inline-flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.25rem;
}

.dt-pill {
  display: inline-block;
  padding: 0.1rem 0.45rem;
  border-radius: 999px;
  font-size: 0.72rem;
  line-height: 1.4;
  font-weight: 500;
  white-space: nowrap;
}

.dt-pill--green {
  background-color: rgba(34, 197, 94, 0.14);
  color: #15803d;
}

[data-theme="dark"] .dt-pill--green {
  background-color: rgba(74, 222, 128, 0.16);
  color: #4ade80;
}

.dt-pill--blue {
  background-color: rgba(59, 130, 246, 0.14);
  color: #1d4ed8;
}

[data-theme="dark"] .dt-pill--blue {
  background-color: rgba(96, 165, 250, 0.16);
  color: #60a5fa;
}

.dt-pill--red {
  background-color: rgba(239, 68, 68, 0.14);
  color: #b91c1c;
}

[data-theme="dark"] .dt-pill--red {
  background-color: rgba(248, 113, 113, 0.16);
  color: #f87171;
}

.dt-pill--accent {
  background-color: var(--vp-c-accent-soft);
  color: var(--vp-c-accent);
}

.dt-pill--neutral {
  background-color: var(--vp-c-bg-soft);
  color: var(--vp-c-text-subtle, var(--vp-c-text));
  border: 1px solid var(--vp-c-border);
}
</style>
