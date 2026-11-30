import { LevelData } from '../types/level';
import level1 from './level1.json';
import level2 from './level2.json';
import level3 from './level3.json';
import level4 from './level4.json';

export const allCases: Record<number, LevelData[]> = {
  1: level1 as LevelData[],
  2: level2 as LevelData[],
  3: level3 as LevelData[],
  4: level4 as LevelData[]
};

export const caseCatalog = Object.values(allCases).flat();

export const caseLevels = [
  { id: 1, title: 'มือใหม่หัดสืบ', detail: 'เริ่มจากเบาะแสที่เชื่อถือได้ทุกข้อ', icon: 'fa-magnifying-glass' },
  { id: 2, title: 'นักสืบฝึกหัด', detail: 'เทียบหลักฐานกับคำให้การเพื่อหาคนที่โกหก', icon: 'fa-user-secret' },
  { id: 3, title: 'ยอดนักสืบ', detail: 'ตามรอยแรงจูงใจและหลักฐานหลายชั้น', icon: 'fa-fingerprint' },
  { id: 4, title: 'ปรมาจารย์', detail: 'สืบคดีที่ต้องใช้ทั้งคำให้การและแฟ้มหลักฐานพิเศษ', icon: 'fa-scale-balanced' },
];

export function caseNumber(caseId: string) {
  return caseId.slice('case_'.length);
}

export function caseTitle(caseData: LevelData) {
  return caseData.level_name.replace(/^คดีที่\s*\d+\s*:\s*/, '');
}

export function isCaseAvailable(caseId: string, solved: readonly string[]) {
  const index = caseCatalog.findIndex(caseData => caseData.id === caseId);
  return index >= 0 && (index === 0 || solved.includes(caseId) || solved.includes(caseCatalog[index - 1].id));
}
