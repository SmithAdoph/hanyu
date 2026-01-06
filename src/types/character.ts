// 汉字数据类型定义
export interface CharacterData {
  id: string;
  char: string;
  pinyin: string[]; // 可能有多个读音
  definition: string;
  radical: string; // 部首
  totalStrokes: number; // 总笔画数
  structure: string; // 结构（左右、上下、独体等）
  components: string[]; // 组成部件
  strokes: StrokePath[]; // 笔画数据
  relatedCharacters: string[]; // 相关汉字
  words: WordExample[]; // 组词
  sentences: SentenceExample[]; // 造句示例
}

export interface StrokePath {
  id: number;
  path: string; // SVG路径
  start: { x: number; y: number }; // 起点
  end: { x: number; y: number }; // 终点
}

export interface WordExample {
  word: string;
  pinyin: string;
  definition: string;
}

export interface SentenceExample {
  sentence: string;
  highlightChar: string; // 高亮的汉字
}

// 搜索结果类型
export interface SearchResults {
  characters: CharacterData[];
  matchedBy: 'pinyin' | 'character' | 'radical' | 'handwriting';
}