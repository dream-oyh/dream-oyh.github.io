import type { Album, Single } from "../types/music";
import rawAlbums from "./music_albums.json";
import rawSingles from "./music_singles.json";

/** 专辑数据库 */
export const albumList: Album[] = rawAlbums as Album[];

/** 单曲数据库 */
export const singleList: Single[] = rawSingles as Single[];
