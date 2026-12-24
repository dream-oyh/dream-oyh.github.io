import type { Game } from "../types/game";

export const gameList: Game[] = [
  {
    name: "茶杯头",
    slot: "cuphead",
    status: "游玩中",
    category: ["类银","跳跃"],
    scores: {
    },
  },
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
  {
    name: "丝之歌",
    slot: "silksong",
    status: "已完成",
    category: ["类银"],
    scores: {
      feel: 8.5,
      art: 8.3,
      narrative: 9,
      difficulty: 9.5,
    },
  },
  {
    name: "星际拓荒",
    slot: "outer-wild",
    status: "已完成",
    category: ["知识锁"],
    scores: {
      feel: 8,
      art: 8,
      narrative: 10,
      difficulty: 8,
    },
  },
  {
    name: "动物井",
    slot: "animal-well",
    status: "已完成",
    category: ["知识锁"],
    scores: {
      feel: 8,
      art: 6.5,
      narrative: 10,
      difficulty: 9.5,
    },
  },
  {
    name: "巴别塔圣歌",
    slot: "tower",
    status: "已放弃",
    category: ["知识锁"],
    scores: {
      feel: 7,
      art: 8,
      narrative: 7,
      difficulty: 8.5,
    },
  },
];
