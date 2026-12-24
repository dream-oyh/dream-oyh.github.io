<template>
  <DataTable
    :columns="columns"
    :rows="bookList"
    :row-key="getRowKey"
    :has-detail="hasNote"
  >
    <template #cell-status="{ row }">
      <span v-if="row.status" class="dt-pill" :class="getStatusPillClass(row.status)">
        {{ row.status }}
      </span>
      <span v-else>-</span>
    </template>

    <template #cell-stars="{ row }">
      <span
        v-if="row.stars"
        class="book-stars-text"
        :title="`${row.stars} / 5`"
      >{{ '★'.repeat(row.stars) + '☆'.repeat(5 - row.stars) }}</span>
      <span v-else>-</span>
    </template>

    <template #cell-time="{ row }">
      {{ formatTime(row) }}
    </template>

    <template #detail="{ row }">
      <div v-if="row.tag?.length" class="book-tag-list">
        <span v-for="t in row.tag" :key="t" class="dt-pill dt-pill--accent">#{{ t }}</span>
      </div>
      <slot :name="row.name">
        <p class="book-no-comments">暂无书评</p>
      </slot>
    </template>
  </DataTable>
</template>

<script setup lang="ts">
import { computed, useSlots } from "vue";
import readBookList_zh from "../data/readBooks_zh";
import readBookList_en from "../data/readBooks_en";
import type { Book } from "../types/book";
import DataTable, { type TableColumn } from "./DataTable.vue";

const props = withDefaults(
  defineProps<{
    database?: string;
  }>(),
  {
    database: "zh",
  },
);

const getValidStart = (book: Book): string => {
  const start = book.time?.start?.trim() ?? "";
  return start === "-" ? "" : start;
};

const columns: TableColumn<Book>[] = [
  { key: "name", label: "名字", align: "left", sortable: false, width: "36%" },
  {
    key: "status",
    label: "状态",
    align: "center",
    sortable: true,
    sortType: "string",
    defaultOrder: "asc",
    width: "12%",
    sortValue: (row) => row.status,
  },
  {
    key: "stars",
    label: "评分",
    align: "center",
    sortable: true,
    sortType: "number",
    defaultOrder: "desc",
    width: "18%",
    sortValue: (row) => (row.stars > 0 ? row.stars : null),
  },
  {
    key: "time",
    label: "阅读时间",
    align: "center",
    sortable: true,
    sortType: "date",
    defaultOrder: "desc",
    width: "34%",
    sortValue: (row) => getValidStart(row),
  },
];

const slots = useSlots();

const bookList = computed<Book[]>(() => {
  if (props.database === "zh") return readBookList_zh;
  if (props.database === "en") return readBookList_en;
  return [];
});

const getRowKey = (book: Book): string => `${book.name}-${book.time?.start ?? ""}`;
const hasNote = (book: Book): boolean => Boolean(slots[book.name] || book.tag?.length);

const getStatusPillClass = (status: NonNullable<Book["status"]>): string => {
  if (status === "read") return "dt-pill--green";
  if (status === "reading") return "dt-pill--blue";
  return "dt-pill--red";
};

const formatTime = (book: Book): string => {
  const start = book.time?.start?.trim();
  const end = book.time?.end?.trim();
  if (!start && (!end || end === "-")) return "-";
  if (start && end && end !== "-") return `${start} ~ ${end}`;
  return start || end || "-";
};
</script>

<style scoped>
.book-stars-text {
  color: #f5a623;
  letter-spacing: 0.05em;
  white-space: nowrap;
}

.book-tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin-bottom: 0.5rem;
}

.book-no-comments {
  margin: 0;
  color: var(--vp-c-text-mute, #888);
  font-style: italic;
}
</style>
