<template>
  <musicTable :columns="columns" :rows="albumList" anchor-prefix="album">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </musicTable>
</template>

<script setup lang="ts">
import { albumList } from "../data/music";
import type { Album } from "../types/music";
import type { TableColumn } from "./DataTable.vue";
import musicTable, { createMusicScoreColumns } from "./musicTable.vue";

const columns: TableColumn<Album>[] = [
  { key: "name", label: "专辑名字", align: "left", sortable: false },
  {
    key: "artist",
    label: "歌手",
    align: "center",
    sortable: true,
    sortType: "string",
    defaultOrder: "asc",
    sortValue: (row) => row.artist,
  },
  ...createMusicScoreColumns<Album>(),
];
</script>
