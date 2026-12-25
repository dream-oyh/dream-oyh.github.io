<template>
  <musicTable :columns="columns" :rows="singleList" anchor-prefix="single">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </musicTable>
</template>

<script setup lang="ts">
import { singleList } from "../data/music";
import type { Single } from "../types/music";
import type { TableColumn } from "./DataTable.vue";
import musicTable, { createMusicScoreColumns } from "./musicTable.vue";

const columns: TableColumn<Single>[] = [
  { key: "name", label: "单曲名字", align: "left", sortable: false },
  {
    key: "album",
    label: "所在专辑",
    align: "center",
    sortable: true,
    sortType: "string",
    defaultOrder: "asc",
    sortValue: (row) => (row.album && row.album !== "-" ? row.album : null),
  },
  {
    key: "artist",
    label: "歌手",
    align: "center",
    sortable: true,
    sortType: "string",
    defaultOrder: "asc",
    sortValue: (row) => row.artist,
  },
  ...createMusicScoreColumns<Single>(),
];
</script>
