export interface MusicScores {
  /** 旋律 */
  melody?: number;
  /** 制作 */
  production?: number;
  /** 叙事 */
  narrative?: number;
  /** 听感 */
  vibe?: number;
}

export interface MusicBase {
  /** 专辑名或单曲名（默认也作为具名插槽名） */
  name: string;
  /** 可选：自定义插槽名（名字含空格、冒号等特殊字符时使用） */
  slot?: string;
  /** 歌手 / 乐队 */
  artist: string;
  /** 四维评分（缺省显示 "-"，排序时沉底，低于 6 分标红） */
  scores?: MusicScores;
  /** 标签（自由字符串数组，展开后以主题色胶囊展示，同书单样式） */
  tags?: string[];
}

export interface Album extends MusicBase {}

export interface Single extends MusicBase {
  /** 所在专辑（缺省显示 "-"） */
  album?: string;
}
