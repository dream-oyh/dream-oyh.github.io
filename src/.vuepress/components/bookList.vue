<template>
  <table class="book-table">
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
      <template v-for="book in sortedBooks" :key="getRowKey(book)">
        <tr
          :class="{ 'has-note': hasNote(book), 'is-expanded': isExpanded(book) }"
          @click="toggleRow(book)"
        >
          <td class="is-left book-name">{{ book.name }}</td>
          <td class="cell-status">
            <span v-if="book.status" class="status" :id="book.status">{{ book.status }}</span>
            <span v-else>-</span>
          </td>
          <td class="cell-stars" :title="book.stars ? `${book.stars} / 5` : undefined">
            <span v-if="book.stars" class="stars-text">{{ '★'.repeat(book.stars) + '☆'.repeat(5 - book.stars) }}</span>
            <span v-else>-</span>
          </td>
          <td class="cell-time">{{ formatTime(book) }}</td>
        </tr>

        <tr v-if="isExpanded(book)" class="detail-row">
          <td :colspan="columns.length" class="detail-cell">
            <div v-if="book.tag?.length" class="book-tag-list">
              <span v-for="t in book.tag" :key="t" class="book-tags">#{{ t }}</span>
            </div>
            <div class="detail-review">
              <slot :name="book.name">
                <p class="no-comments">暂无书评</p>
              </slot>
            </div>
          </td>
        </tr>
      </template>
    </tbody>
  </table>
</template>

<script setup lang="ts">
import { computed, ref, useSlots } from "vue";
import readBookList_zh from "../data/readBooks_zh";
import readBookList_en from "../data/readBooks_en";
import type { Book } from "../types/book";

type SortKey = "status" | "stars" | "time";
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
    database?: string;
  }>(),
  {
    database: "zh",
  },
);

const columns: ColumnDef[] = [
  { key: "name", label: "名字", align: "left", sortable: false },
  { key: "status", label: "状态", align: "center", sortable: true, defaultOrder: "asc" },
  { key: "stars", label: "评分", align: "center", sortable: true, defaultOrder: "desc" },
  { key: "time", label: "阅读时间", align: "center", sortable: true, defaultOrder: "desc" },
];

const slots = useSlots();
const sortKey = ref<SortKey | null>(null);
const sortOrder = ref<SortOrder>(null);
const expandedKeys = ref<Set<string>>(new Set());

const bookList = computed<Book[]>(() => {
  if (props.database === "zh") return readBookList_zh;
  if (props.database === "en") return readBookList_en;
  return [];
});

const getRowKey = (book: Book): string => `${book.name}-${book.time?.start ?? ""}`;
const hasNote = (book: Book): boolean => Boolean(slots[book.name] || book.tag?.length);
const isExpanded = (book: Book): boolean => expandedKeys.value.has(getRowKey(book));

const toggleRow = (book: Book): void => {
  if (!hasNote(book)) return;
  const key = getRowKey(book);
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

const formatTime = (book: Book): string => {
  const start = book.time?.start?.trim();
  const end = book.time?.end?.trim();
  if (!start && (!end || end === "-")) return "-";
  if (start && end && end !== "-") return `${start} ~ ${end}`;
  return start || end || "-";
};

const getValidStart = (book: Book): string => {
  const start = book.time?.start?.trim() ?? "";
  return start === "-" ? "" : start;
};

const sortedBooks = computed<Book[]>(() => {
  const rows = [...bookList.value];
  const key = sortKey.value;
  const order = sortOrder.value;
  if (!key || !order) return rows;

  const dir = order === "asc" ? 1 : -1;

  return rows.sort((a, b) => {
    if (key === "stars") {
      const va = a.stars;
      const vb = b.stars;
      const aValid = typeof va === "number" && Number.isFinite(va) && va > 0;
      const bValid = typeof vb === "number" && Number.isFinite(vb) && vb > 0;
      if (!aValid && !bValid) return 0;
      if (!aValid) return 1;
      if (!bValid) return -1;
      return (va - vb) * dir;
    }

    if (key === "status") {
      const sa = a.status ?? "";
      const sb = b.status ?? "";
      if (!sa && !sb) return 0;
      if (!sa) return 1;
      if (!sb) return -1;
      return sa.localeCompare(sb, "zh-CN") * dir;
    }

    const ta = getValidStart(a);
    const tb = getValidStart(b);
    if (!ta && !tb) return 0;
    if (!ta) return 1;
    if (!tb) return -1;
    return ta.localeCompare(tb) * dir;
  });
});
</script>

<style scoped>
/* 外观沿用主题原生 Markdown 表格，仅保留排序、主题色高亮与标签样式 */
.is-left {
  text-align: left;
}

.is-center,
.cell-status,
.cell-stars,
.cell-time {
  text-align: center !important;
}

.cell-status,
.cell-stars,
.cell-time {
  white-space: nowrap;
}

.cell-time {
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

.has-note .book-name {
  color: var(--vp-c-accent);
}

.has-note:hover,
.has-note.is-expanded {
  background-color: var(--vp-c-accent-soft, rgba(138, 86, 216, 0.1));
}

.has-note:hover td {
  color: var(--vp-c-accent);
}

.stars-text {
  color: #f5a623;
  letter-spacing: 0.05em;
}

.status {
  display: inline-block;
  padding: 0.1rem 0.45rem;
  border-radius: 999px;
  font-size: 0.72rem;
  line-height: 1.4;
  font-weight: 500;
  white-space: nowrap;
}

.status#read {
  background-color: rgba(34, 197, 94, 0.14);
  color: #15803d;
}

[data-theme="dark"] .status#read {
  background-color: rgba(74, 222, 128, 0.16);
  color: #4ade80;
}

.status#reading {
  background-color: rgba(59, 130, 246, 0.14);
  color: #1d4ed8;
}

[data-theme="dark"] .status#reading {
  background-color: rgba(96, 165, 250, 0.16);
  color: #60a5fa;
}

.status#dropped {
  background-color: rgba(239, 68, 68, 0.14);
  color: #b91c1c;
}

[data-theme="dark"] .status#dropped {
  background-color: rgba(248, 113, 113, 0.16);
  color: #f87171;
}

.detail-cell {
  text-align: left;
}

.book-tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin-bottom: 0.5rem;
}

.book-tags {
  display: inline-block;
  padding: 0.1rem 0.45rem;
  border-radius: 999px;
  background-color: var(--vp-c-accent-soft);
  color: var(--vp-c-accent);
  font-size: 0.72rem;
  line-height: 1.4;
  font-weight: 500;
}

.detail-review :deep(p:first-child),
.detail-review :deep(ul:first-child),
.detail-review :deep(ol:first-child) {
  margin-top: 0;
}

.detail-review :deep(p:last-child),
.detail-review :deep(ul:last-child),
.detail-review :deep(ol:last-child) {
  margin-bottom: 0;
}

.no-comments {
  margin: 0;
  color: var(--vp-c-text-mute, #888);
  font-style: italic;
}
</style>
