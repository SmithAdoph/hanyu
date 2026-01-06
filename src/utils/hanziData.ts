// 本地汉字笔顺数据
import type { CharacterJson } from 'hanzi-writer';

// 从本地 all.json 文件加载的汉字数据
let hanziData: Record<string, CharacterJson> | null = null;

/**
 * 加载本地汉字数据文件
 * @returns Promise<Record<string, CharacterJson>>
 */
export const loadLocalHanziData = async (): Promise<Record<string, CharacterJson>> => {
  if (hanziData) {
    return hanziData;
  }
  
  try {
    // 从 public 目录加载本地汉字数据文件
    const response = await fetch('/all.json');
    if (!response.ok) {
      throw new Error(`Failed to load hanzi data: ${response.status}`);
    }
    
    const data = await response.json();
    hanziData = data;
    return data;
  } catch (error) {
    console.error('Error loading local hanzi data:', error);
    return {};
  }
};

/**
 * 获取本地汉字数据
 * @param char 要查询的汉字
 * @returns 汉字数据或 null
 */
export const getLocalHanziData = async (char: string): Promise<CharacterJson | null> => {
  if (!hanziData) {
    await loadLocalHanziData();
  }
  
  return hanziData?.[char] || null;
};

/**
 * 检查是否支持某个汉字
 * @param char 要检查的汉字
 * @returns 是否支持
 */
export const isHanziSupported = async (char: string): Promise<boolean> => {
  const data = await getLocalHanziData(char);
  return data !== null;
};

/**
 * 预加载所有汉字数据
 * @returns Promise<void>
 */
export const preloadHanziData = async (): Promise<void> => {
  await loadLocalHanziData();
};

/**
 * 获取所有支持的汉字列表
 * @returns 支持的汉字列表
 */
export const getSupportedHanziList = (): string[] => {
  if (!hanziData) {
    return [];
  }
  return Object.keys(hanziData);
};