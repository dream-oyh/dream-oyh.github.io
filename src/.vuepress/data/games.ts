import type { Game } from "../types/game";

export const gameList: Game[] = [
  {
    name: "蔚蓝",
    slot: "celeste",
    status: "已完成",
    category: "跳跃",
    scores: {
      feel: 10,
      art: 9,
      narrative: 8,
      difficulty: 9.0,
    },
  },
  {
    name: "空洞骑士",
    slot: "hollow-knight",
    status: "已完成",
    category: ["类银"],
    scores: {
      feel: 8,
      art: 9.6,
      narrative: 7,
      difficulty: 8,
    },
  },
];
