export interface Paper {
  /** 论文简称（主列显示，默认也作为具名插槽名） */
  name: string;
  /** 可选：完整论文标题（展开后显示在顶部） */
  fullTitle?: string;
  /** 可选：自定义插槽名 */
  slot?: string;
  /** 方向/类别标签（自由字符串数组，无需固定枚举） */
  tags?: string[];
  /** 年月（如 "2026-10"），支持排序 */
  date?: string;
  /** 一句话总结（默认空，显示 "-"） */
  summary?: string;
  /** 原文链接（表格中显示为 src 外链） */
  url?: string;
}
