import type { Game } from "../types/game";

export const gameList: Game[] = [
  {
    name: "蔚蓝",
    slot: "celeste",
    status: "已完成",
    category: "跑酷",
    scores: {
      feel: 9.8,
      art: 9.2,
      narrative: 9.0,
      difficulty: 9.0,
    },
  },
  {
    name: "空洞骑士",
    slot: "hollow-knight",
    status: "已完成",
    category: ["类银", "魂类"],
    scores: {
      feel: 9.5,
      art: 9.6,
      narrative: 8.8,
      difficulty: 8.5,
    },
  },
  {
    name: "示例游戏（未评分）",
    slot: "example",
    status: "游玩中",
    category: "肉鸽",
    scores: {},
  },
];
