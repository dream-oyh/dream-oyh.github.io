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
  /** Optional value used for default cell display (defaults to sortValue or row[key]) */
  displayValue?: (row: T) => unknown;
  /** Optional formatter for default cell display */
  format?: (value: number | string) => string;
  /** Highlight numeric score cells (< 6 red, >= 10 bold). Defaults to true when sortType is "number". */
  highlightScore?: boolean;
  /** Optional fixed column width (e.g. "28%" or "90px") used with table-layout: fixed */
  width?: string;
  /** Optional cell class for custom alignment/wrapping */
  cellClass?: string;
}
</script>

<script setup lang="ts" generic="T">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRoute } from "vuepress/client";

const props = withDefaults(
  defineProps<{
    columns: TableColumn<T>[];
    rows: T[];
    rowKey: (row: T) => string;
    hasDetail?: (row: T) => boolean;
    /** Name column class for accent highlight on expandable rows */
    primaryColumnKey?: string;
    /** Optional anchor id prefix (e.g. "paper" enables #paper-<rowKey> auto-expand & scroll) */
    anchorPrefix?: string;
  }>(),
  {
    hasDetail: () => false,
    primaryColumnKey: undefined,
    anchorPrefix: undefined,
  },
);

const route = useRoute();
const tableRef = ref<HTMLTableElement | null>(null);
const lockedWidths = ref<string[] | null>(null);
const sortKey = ref<string | null>(null);
const sortOrder = ref<SortOrder>(null);
const expandedKeys = ref<Set<string>>(new Set());

const getRowAnchorId = (row: T): string | undefined =>
  props.anchorPrefix ? `${props.anchorPrefix}-${props.rowKey(row)}` : undefined;

const expandAndScrollToHash = (rawHash: string): void => {
  if (!props.anchorPrefix || !rawHash) return;
  const hash = decodeURIComponent(rawHash.replace(/^#/, ""));
  const prefix = `${props.anchorPrefix}-`;
  if (!hash.startsWith(prefix)) return;

  const targetRow = props.rows.find((row) => getRowAnchorId(row) === hash);
  if (!targetRow) return;

  if (isRowExpandable(targetRow)) {
    const key = props.rowKey(targetRow);
    if (!expandedKeys.value.has(key)) {
      const next = new Set(expandedKeys.value);
      next.add(key);
      expandedKeys.value = next;
    }
  }

  void nextTick(() => {
    document.getElementById(hash)?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
};

const handleAnchorClick = (event: MouseEvent): void => {
  if (!props.anchorPrefix) return;
  const target = event.target as HTMLElement | null;
  const anchor = target?.closest?.("a[href^='#']") as HTMLAnchorElement | null;
  if (!anchor) return;
  const href = anchor.getAttribute("href") ?? "";
  if (href.startsWith(`#${props.anchorPrefix}-`)) {
    expandAndScrollToHash(href);
  }
};

// Auto-measure natural column proportions once on mount, then freeze them as percentages
// so expanding detail rows never shifts columns and resizing still scales smoothly.
onMounted(() => {
  const table = tableRef.value;
  if (table) {
    const headerCells = Array.from(table.querySelectorAll("thead th"));
    if (headerCells.length) {
      const widths = headerCells.map((th) => th.getBoundingClientRect().width);
      const total = widths.reduce((sum, w) => sum + w, 0);
      if (total > 0) {
        lockedWidths.value = widths.map((w) => `${((w / total) * 100).toFixed(2)}%`);
      }
    }
  }

  if (props.anchorPrefix) {
    expandAndScrollToHash(route.hash || window.location.hash);
    document.addEventListener("click", handleAnchorClick);
  }
});

onBeforeUnmount(() => {
  document.removeEventListener("click", handleAnchorClick);
});

watch(
  () => route.hash,
  (newHash) => {
    expandAndScrollToHash(newHash);
  },
);

const getColWidth = (col: TableColumn<T>, index: number): string | undefined =>
  col.width ?? lockedWidths.value?.[index];

const primaryKey = computed<string>(() => props.primaryColumnKey ?? props.columns[0]?.key ?? "");

const isRowExpandable = (row: T): boolean => props.hasDetail(row);
const hasAnyExpandable = computed<boolean>(() => props.rows.some((row) => isRowExpandable(row)));
const hasExpandedRows = computed<boolean>(() => expandedKeys.value.size > 0);
const isExpanded = (row: T): boolean => expandedKeys.value.has(props.rowKey(row));

const collapseAll = (): void => {
  if (!expandedKeys.value.size) return;
  expandedKeys.value = new Set();
};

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

const isSortAsc = (key: string): boolean => sortKey.value === key && sortOrder.value === "asc";
const isSortDesc = (key: string): boolean => sortKey.value === key && sortOrder.value === "desc";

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

const getDisplayRawValue = (col: TableColumn<T>, row: T): unknown => {
  if (col.displayValue) return col.displayValue(row);
  if (col.sortValue) return col.sortValue(row);
  return getRawCellValue(row, col.key);
};

const formatCellValue = (col: TableColumn<T>, row: T): string => {
  const val = getDisplayRawValue(col, row);
  if (isEmptyValue(val)) return "-";
  if (col.format) return col.format(val as number | string);
  return String(val);
};

const getScoreClasses = (col: TableColumn<T>, row: T): Record<string, boolean> | undefined => {
  const enabled = col.highlightScore ?? col.sortType === "number";
  if (!enabled) return undefined;
  const val = getDisplayRawValue(col, row);
  if (typeof val !== "number" || !Number.isFinite(val)) return undefined;
  return {
    "dt-score-low": val < 6,
    "dt-score-max": val >= 10,
  };
};
</script>

<template>
  <div class="dt-root">
    <div v-if="hasAnyExpandable" class="dt-toolbar">
      <button
        type="button"
        class="dt-collapse-btn"
        :disabled="!hasExpandedRows"
        @click="collapseAll"
      >
        全部收起
      </button>
    </div>

    <div class="dt-scroll">
    <table ref="tableRef" class="dt-table" :class="{ 'dt-fixed': lockedWidths !== null }">
      <colgroup>
        <col
          v-for="(col, index) in columns"
          :key="col.key"
          :style="getColWidth(col, index) ? { width: getColWidth(col, index) } : undefined"
        />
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
            <span class="dt-th-inner">
              <span>{{ col.label }}</span>
              <span v-if="col.sortable" class="dt-sort-icons" aria-hidden="true">
                <svg
                  class="dt-sort-arrow"
                  :class="{ 'is-on': isSortAsc(col.key) }"
                  viewBox="0 0 10 6"
                  width="8"
                  height="5"
                >
                  <path d="M5 0.5L9.2 5.2H0.8L5 0.5Z" fill="currentColor" />
                </svg>
                <svg
                  class="dt-sort-arrow"
                  :class="{ 'is-on': isSortDesc(col.key) }"
                  viewBox="0 0 10 6"
                  width="8"
                  height="5"
                >
                  <path d="M5 5.5L0.8 0.8H9.2L5 5.5Z" fill="currentColor" />
                </svg>
              </span>
            </span>
          </th>
        </tr>
      </thead>

      <tbody>
        <template v-for="(row, rowIndex) in sortedRows" :key="rowKey(row)">
          <tr
            :id="getRowAnchorId(row)"
            :class="{
              'dt-row-odd': rowIndex % 2 === 0,
              'dt-has-detail': isRowExpandable(row),
              'dt-expanded': isExpanded(row),
            }"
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
                <span :class="getScoreClasses(col, row)">
                  {{ formatCellValue(col, row) }}
                </span>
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
  </div>
</template>

<style scoped>
/* 外观完全沿用主题原生 Markdown 表格，仅保留固定列宽、排序、主题色高亮与对齐规则 */
.dt-root {
  position: relative;
  z-index: 1;
  margin: 1rem 0;
}

.dt-toolbar {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 0.35rem;
}

.dt-collapse-btn {
  padding: 0.18rem 0.6rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 6px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-subtle, var(--vp-c-text));
  font-size: 0.78rem;
  line-height: 1.4;
  cursor: pointer;
  transition: color 0.12s ease, border-color 0.12s ease, background-color 0.12s ease, opacity 0.12s ease;
}

.dt-collapse-btn:not(:disabled):hover {
  border-color: var(--vp-c-accent);
  background: var(--vp-c-accent-soft);
  color: var(--vp-c-accent);
}

.dt-collapse-btn:disabled {
  opacity: 0.45;
  cursor: default;
}

.dt-scroll {
  overflow-x: auto;
}

.dt-table {
  display: table;
  width: 100%;
  min-width: 560px;
  margin: 0;
  table-layout: auto;
}

.dt-table.dt-fixed {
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

.dt-th-inner {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
}

.dt-sort-icons {
  display: inline-flex;
  flex-direction: column;
  justify-content: center;
  gap: 2px;
  line-height: 0;
}

.dt-sort-arrow {
  display: block;
  color: var(--vp-c-text-mute, currentColor);
  opacity: 0.35;
  transition: color 0.15s ease, opacity 0.15s ease;
}

.dt-sort-arrow.is-on {
  color: var(--vp-c-accent);
  opacity: 1;
}

/* 斑马纹按数据行索引固定（不受展开行影响），悬浮通过 inset box-shadow 均匀叠加在斑马纹之上 */
.dt-table tbody tr,
.dt-table tbody tr:nth-child(odd) {
  background: transparent !important;
  transition: none !important;
  scroll-margin-top: calc(var(--navbar-height) + 16px);
}

.dt-table tbody tr > td {
  background-color: transparent;
  box-shadow: inset 0 0 0 9999px transparent;
  transition: box-shadow 0.08s ease, color 0.08s ease;
}

.dt-table tbody tr.dt-row-odd > td {
  background-color: var(--vp-c-bg-alt, #f6f8fa);
}

.dt-table tbody tr.dt-has-detail {
  cursor: pointer;
}

.dt-table tbody tr.dt-has-detail .dt-primary-cell {
  color: var(--vp-c-accent);
}

.dt-table tbody tr.dt-has-detail:hover > td,
.dt-table tbody tr.dt-has-detail.dt-expanded > td {
  box-shadow: inset 0 0 0 9999px var(--vp-c-accent-soft, rgba(138, 86, 216, 0.12));
}

.dt-table tbody tr.dt-has-detail:hover > td {
  color: var(--vp-c-accent);
}

.dt-detail-cell {
  text-align: left !important;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.dt-detail-cell :deep(h1),
.dt-detail-cell :deep(h2),
.dt-detail-cell :deep(h3),
.dt-detail-cell :deep(h4) {
  margin: 0.85rem 0 0.4rem !important;
  padding: 0 !important;
  border: none !important;
  font-weight: 600;
  line-height: 1.4;
}

.dt-detail-cell :deep(> :is(h1, h2, h3, h4):first-child) {
  margin-top: 0.1rem !important;
}

/* H1：左侧主题色竖条 + 主题色胶囊底标（紧凑醒目） */
.dt-detail-cell :deep(h1) {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--vp-c-accent);
}

.dt-detail-cell :deep(h1::before) {
  content: "";
  display: inline-block;
  width: 3px;
  height: 1.15em;
  flex-shrink: 0;
  border-radius: 2px;
  background-color: var(--vp-c-accent);
}

.dt-detail-cell :deep(h1 > .header-anchor) {
  display: inline-block;
  padding: 0.08rem 0.55rem;
  border-radius: 999px;
  background-color: var(--vp-c-accent-soft);
  border: 1px solid var(--vp-c-accent);
  border-color: color-mix(in srgb, var(--vp-c-accent) 32%, transparent);
  color: var(--vp-c-accent);
  line-height: 1.45;
}

/* H2：左侧主题色竖条 + 紧凑加粗正文色 */
.dt-detail-cell :deep(h2) {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  font-size: 0.88rem;
  font-weight: 700;
  color: var(--vp-c-text);
}

.dt-detail-cell :deep(h2::before) {
  content: "";
  display: inline-block;
  width: 3px;
  height: 1em;
  flex-shrink: 0;
  border-radius: 2px;
  background-color: var(--vp-c-accent);
}

/* H3：细竖条 + 主题色小号加粗 */
.dt-detail-cell :deep(h3) {
  padding: 0.05rem 0 0.05rem 0.5rem !important;
  border-left: 2px solid var(--vp-c-accent) !important;
  font-size: 0.84rem;
  color: var(--vp-c-accent);
}

/* H4：底部虚线 + 轻量小标题 */
.dt-detail-cell :deep(h4) {
  padding: 0 0 0.2rem !important;
  border-bottom: 1px dashed var(--vp-c-border) !important;
  font-size: 0.8rem;
  color: var(--vp-c-text-subtle, var(--vp-c-text));
}

.dt-detail-cell :deep(.header-anchor) {
  color: inherit;
  text-decoration: none;
  pointer-events: none;
}

.dt-detail-cell :deep(.header-anchor::before) {
  display: none;
}

.dt-detail-cell :deep(table) {
  margin: 0.55rem 0;
}

.dt-detail-cell :deep(figure) {
  margin: 0.75rem 0;
}

.dt-detail-cell :deep(img) {
  max-width: 100%;
  border-radius: 6px;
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

.dt-pill--teal {
  background-color: rgba(20, 184, 166, 0.15);
  color: #0f766e;
}

[data-theme="dark"] .dt-pill--teal {
  background-color: rgba(45, 212, 191, 0.16);
  color: #2dd4bf;
}

.dt-pill--amber {
  background-color: rgba(245, 158, 11, 0.15);
  color: #b45309;
}

[data-theme="dark"] .dt-pill--amber {
  background-color: rgba(251, 191, 36, 0.16);
  color: #fbbf24;
}

.dt-pill--pink {
  background-color: rgba(236, 72, 153, 0.14);
  color: #be185d;
}

[data-theme="dark"] .dt-pill--pink {
  background-color: rgba(244, 114, 182, 0.16);
  color: #f472b6;
}

.dt-pill--indigo {
  background-color: rgba(99, 102, 241, 0.14);
  color: #4338ca;
}

[data-theme="dark"] .dt-pill--indigo {
  background-color: rgba(129, 140, 248, 0.18);
  color: #a5b4fc;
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

/* 通用分数高亮规则（< 6 标红，>= 10 加粗） */
.dt-score-low {
  color: #dc2626;
  font-weight: 500;
}

[data-theme="dark"] .dt-score-low {
  color: #f87171;
}

.dt-score-max {
  font-weight: 700;
  color: var(--vp-c-accent);
}
</style>
