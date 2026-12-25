import meta from "../data/meta.json";

/** 游戏进程列表：统一维护在 data/meta.json */
export const GAME_STATUSES: readonly string[] = meta.gameStatuses;
export type GameStatus = (typeof GAME_STATUSES)[number];

/** 游戏类别列表：统一维护在 data/meta.json */
export const GAME_CATEGORIES: readonly string[] = meta.gameCategories;
export type GameCategory = (typeof GAME_CATEGORIES)[number];

export interface GameScores {
    /** 操作手感 */
    feel?: number;
    /** 美术 */
    art?: number;
    /** 叙事 */
    narrative?: number;
    /** 难度 */
    difficulty?: number;
}

export interface Game {
    /** 游戏名（默认也作为具名插槽名使用） */
    name: string;
    /** 可选：自定义插槽名（当游戏名含冒号、空格等特殊字符时使用） */
    slot?: string;
    /** 游戏进程 */
    status?: GameStatus;
    /** 游戏类别（统一为数组） */
    category?: GameCategory[];
    /** 四维评分（缺省显示 -，排序时排在最后） */
    scores?: GameScores;
}
