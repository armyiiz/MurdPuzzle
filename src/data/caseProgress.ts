import type { CellState, GridState } from '../hooks/useGameLogic';
import { caseCatalog, isCaseAvailable } from './allCases';

export type AccusationDraft = { suspect: string; weapon: string; location: string; motive: string };
export const emptyAccusation: AccusationDraft = { suspect: '', weapon: '', location: '', motive: '' };

export type CaseProgress = {
  gridState: GridState;
  testimonyStates: Record<number, number>;
  notes: string;
  accusationDraft: AccusationDraft;
  clueIndex: number;
  readerScroll: number;
  view: 'clues' | 'grid';
  updatedAt: number;
};

type CaseUpdate = Partial<Omit<CaseProgress, 'updatedAt'>>;
type ProgressEntry = { progress: CaseProgress; status: 'empty' | 'saved' | 'error' };
const savePrefix = 'murdle_save_';
export const completionKey = 'solvedCases';
const validIds = new Set(caseCatalog.map(caseData => caseData.id));
const cellStates = new Set(['empty', 'O', 'X', '?', 'A']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function initialProgress(): CaseProgress {
  return {
    gridState: {}, testimonyStates: {}, notes: '', accusationDraft: { ...emptyAccusation },
    clueIndex: 0, readerScroll: 0, view: 'clues', updatedAt: 0,
  };
}

function nonNegativeNumber(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0;
}

function isCellState(value: unknown): value is CellState {
  return typeof value === 'string' && cellStates.has(value);
}

function normalizeGrid(value: unknown): GridState {
  if (!isRecord(value)) return {};
  return Object.fromEntries(Object.entries(value).flatMap(([block, cells]) => {
    if (!isRecord(cells)) return [];
    const marks = Object.entries(cells).flatMap(([key, state]) => isCellState(state) ? [[key, state] as const] : []);
    return [[block, Object.fromEntries(marks)] as const];
  }));
}

function parseProgress(value: string): CaseProgress {
  const raw: unknown = JSON.parse(value);
  if (!isRecord(raw) || (raw.schemaVersion !== undefined && raw.schemaVersion !== 1)) throw new Error('Invalid case save');
  if (!isRecord(raw.gridState) && !isRecord(raw.testimonyStates) && typeof raw.notes !== 'string') {
    throw new Error('Empty case save');
  }

  const draft = { ...emptyAccusation };
  if (isRecord(raw.accusationDraft)) {
    for (const field of Object.keys(draft) as (keyof AccusationDraft)[]) {
      const choice = raw.accusationDraft[field];
      if (typeof choice === 'string') draft[field] = choice;
    }
  }

  return {
    gridState: normalizeGrid(raw.gridState),
    testimonyStates: isRecord(raw.testimonyStates) ? Object.fromEntries(
      Object.entries(raw.testimonyStates).flatMap(([index, state]) => /^\d+$/.test(index) && (state === 0 || state === 1 || state === 2) ? [[index, state] as const] : []),
    ) : {},
    notes: typeof raw.notes === 'string' ? raw.notes : '',
    accusationDraft: draft,
    clueIndex: nonNegativeNumber(raw.clueIndex),
    readerScroll: nonNegativeNumber(raw.readerScroll),
    view: raw.view === 'grid' ? 'grid' : 'clues',
    updatedAt: nonNegativeNumber(raw.updatedAt),
  };
}

export function readCaseProgress(caseId: string): ProgressEntry {
  try {
    const raw = window.localStorage.getItem(savePrefix + caseId);
    return raw ? { progress: parseProgress(raw), status: 'saved' } : { progress: initialProgress(), status: 'empty' };
  } catch {
    return { progress: initialProgress(), status: 'error' };
  }
}

export function writeCaseProgress(caseId: string, update: CaseUpdate) {
  const existing = readCaseProgress(caseId);
  if (existing.status === 'error') return false;
  try {
    window.localStorage.setItem(savePrefix + caseId, JSON.stringify({
      ...existing.progress, ...update, schemaVersion: 1, updatedAt: Date.now(),
    }));
    return true;
  } catch {
    return false;
  }
}

export function readCompletedCases(): string[] | null {
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(completionKey) ?? '[]');
    return Array.isArray(raw) ? [...new Set(raw.filter(id => typeof id === 'string' && validIds.has(id)))] : null;
  } catch {
    return null;
  }
}

export function writeCompletedCases(ids: string[]) {
  try {
    window.localStorage.setItem(completionKey, JSON.stringify(ids));
    return true;
  } catch {
    return false;
  }
}

export function findOpenInvestigations(solved: readonly string[]) {
  const open: { id: string; updatedAt: number }[] = [];
  for (const caseData of caseCatalog) {
    if (solved.includes(caseData.id) || !isCaseAvailable(caseData.id, solved)) continue;
    const { progress, status } = readCaseProgress(caseData.id);
    if (status !== 'saved') continue;
    const hasWork = progress.updatedAt > 0 || Boolean(progress.notes.trim()) ||
      Object.values(progress.testimonyStates).some(state => state !== 0) ||
      Object.values(progress.gridState).some(block => Object.values(block).some(state => state !== 'empty' && state !== 'A'));
    if (hasWork) open.push({ id: caseData.id, updatedAt: progress.updatedAt });
  }
  return open.sort((a, b) => b.updatedAt - a.updatedAt).map(entry => entry.id);
}
