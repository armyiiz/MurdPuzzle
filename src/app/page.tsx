'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { LevelData, ScreenState } from '../types/level';
import { caseCatalog, isCaseAvailable } from '../data/allCases';
import { findOpenInvestigations, readCaseProgress, readCompletedCases, writeCompletedCases } from '../data/caseProgress';
import { MainMenu } from '../components/screens/MainMenu';
import { SettingsScreen } from '../components/screens/SettingsScreen';
import { HowToPlay } from '../components/screens/HowToPlay';
import { LevelSelect } from '../components/screens/LevelSelect';
import { CaseSelect } from '../components/screens/CaseSelect';
import { GamePlay } from '../components/screens/GamePlay';

type View = 'clues' | 'grid';
type CaseEntry = ReturnType<typeof readCaseProgress>;
type OtherScreen = Exclude<ScreenState, 'GAME'>;
type Navigation = { level: number; step: number } & (
  { screen: OtherScreen } | { screen: 'GAME'; caseId: string; view: View; readerBehind?: boolean }
);

const home: Navigation = { screen: 'MENU', level: 1, step: 0 };

function writeNavigation(next: Navigation, replace = false) {
  const state = { ...window.history.state, murdPuzzle: next };
  if (replace) window.history.replaceState(state, '');
  else window.history.pushState(state, '');
}

export default function Home() {
  const [navigation, setNavigation] = useState<Navigation>(home);
  const currentNavigation = useRef<Navigation>(home);
  const [caseEntry, setCaseEntry] = useState<CaseEntry | null>(null);
  const [solvedCases, setSolvedCases] = useState<string[]>([]);
  const [openIds, setOpenIds] = useState<string[]>([]);
  const [storageReady, setStorageReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const { screen, level: selectedLevel } = navigation;

  const applyNavigation = useCallback((next: Navigation, entry?: CaseEntry) => {
    const previous = currentNavigation.current;
    if (next.screen === 'GAME' && (previous.screen !== 'GAME' || next.caseId !== previous.caseId)) {
      setCaseEntry(entry ?? readCaseProgress(next.caseId));
    }
    currentNavigation.current = next;
    setNavigation(next);
  }, []);

  useEffect(() => {
    const originalScrollRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    writeNavigation(home, true);

    function restoreNavigation(event: PopStateEvent) {
      const next: Navigation = event.state?.murdPuzzle ?? home;
      if (next.screen === 'GAME') {
        const stored = readCompletedCases();
        const isKnown = caseCatalog.some(caseData => caseData.id === next.caseId);
        if (!isKnown || (stored && !isCaseAvailable(next.caseId, stored))) {
          applyNavigation({ screen: 'CASE_SELECT', level: next.level, step: next.step });
          return;
        }
      }
      applyNavigation(next);
    }

    window.addEventListener('popstate', restoreNavigation);
    return () => {
      window.removeEventListener('popstate', restoreNavigation);
      window.history.scrollRestoration = originalScrollRestoration;
    };
  }, [applyNavigation]);

  useEffect(() => {
    function restore() {
      const stored = readCompletedCases();
      setStorageError(stored === null);
      if (stored) {
        setSolvedCases(stored);
        setOpenIds(findOpenInvestigations(stored));
      }
      setStorageReady(true);
    }

    const timer = window.setTimeout(restore, 0);
    window.addEventListener('storage', restore);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('storage', restore);
    };
  }, []);

  useEffect(() => {
    if (screen === 'GAME' || !storageReady) return;
    const timer = window.setTimeout(() => setOpenIds(findOpenInvestigations(solvedCases)), 0);
    return () => window.clearTimeout(timer);
  }, [screen, solvedCases, storageReady]);

  useLayoutEffect(() => {
    if (screen !== 'GAME') window.scrollTo({ top: 0, behavior: 'instant' });
  }, [screen, selectedLevel]);

  const recentCase = caseCatalog.find(caseData => caseData.id === openIds[0]);
  const nextCase = caseCatalog.find(caseData => !solvedCases.includes(caseData.id) && isCaseAvailable(caseData.id, solvedCases));
  const featuredCase = recentCase ?? nextCase;

  function openScreen(next: OtherScreen, level = selectedLevel) {
    const previous = currentNavigation.current;
    if (previous.screen === next && previous.level === level) return;
    const destination: Navigation = { screen: next, level, step: previous.step + 1 };
    writeNavigation(destination);
    applyNavigation(destination);
  }

  function openCase(caseData: LevelData, forcedView?: View) {
    if (!isCaseAvailable(caseData.id, solvedCases)) return;
    const entry = readCaseProgress(caseData.id);
    const destination: Navigation = {
      screen: 'GAME', level: caseData.difficulty, caseId: caseData.id,
      view: forcedView ?? entry.progress.view, step: currentNavigation.current.step + 1,
    };
    writeNavigation(destination);
    applyNavigation(destination, entry);
  }

  function openCaseView(view: View) {
    const previous = currentNavigation.current;
    if (previous.screen !== 'GAME' || previous.view === view) return;
    if (view === 'clues' && previous.readerBehind) {
      window.history.back();
      return;
    }
    const destination: Navigation = { ...previous, view, readerBehind: view === 'grid', step: previous.step + 1 };
    writeNavigation(destination);
    applyNavigation(destination);
  }

  function setProgress(ids: string[]) {
    const saved = writeCompletedCases(ids);
    setSolvedCases(ids);
    setStorageError(!saved);
    return saved;
  }

  function completeCase(id: string) {
    const stored = readCompletedCases();
    if (stored === null) {
      setSolvedCases([...new Set([...solvedCases, id])]);
      setStorageError(true);
      return false;
    }
    if (stored.includes(id)) return true;
    return setProgress([...new Set([...stored, ...solvedCases, id])]);
  }

  function goBack() {
    if (currentNavigation.current.step > 0) window.history.back();
    else openScreen('MENU');
  }

  const selectedCase = navigation.screen === 'GAME' ? caseCatalog.find(caseData => caseData.id === navigation.caseId) : undefined;
  const followingCase = selectedCase ? caseCatalog[caseCatalog.indexOf(selectedCase) + 1] : undefined;

  return (
    <div className="mp-shell">
      <header className="mp-topbar">
        <div className="mp-topbar-inner">
          <div className="mp-topbar-left">
            {screen !== 'MENU' && (
              <button type="button" className="mp-icon-button mp-back-button" aria-label="กลับไปหน้าก่อนหน้า" onClick={goBack}>
                <i className="fa-solid fa-arrow-left" aria-hidden="true" />
              </button>
            )}
            <button type="button" className="mp-brand" onClick={() => openScreen('MENU')} aria-label="หน้าหลัก MurdPuzzle">
              <span className="mp-brand-icon"><i className="fa-solid fa-magnifying-glass" aria-hidden="true" /></span>
              <span>MurdPuzzle</span>
            </button>
          </div>
          <div className="mp-topbar-actions">
            <button type="button" className="mp-icon-button" onClick={() => openScreen('HOW_TO_PLAY')} aria-label="วิธีเล่น" title="วิธีเล่น" aria-current={screen === 'HOW_TO_PLAY' ? 'page' : undefined}>
              <i className="fa-solid fa-circle-question" aria-hidden="true" />
            </button>
            <button type="button" className="mp-icon-button" onClick={() => openScreen('SETTINGS')} aria-label="ตั้งค่า" title="ตั้งค่า" aria-current={screen === 'SETTINGS' ? 'page' : undefined}>
              <i className="fa-solid fa-gear" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main className={screen === 'GAME' ? 'mp-main mp-main-game' : 'mp-main'}>
        {storageError && <p className="mp-alert" role="status">เครื่องนี้มีปัญหาในการอ่านหรือบันทึกประวัติปิดคดี</p>}
        {screen === 'MENU' && (
          <MainMenu
            featuredCase={featuredCase}
            isResume={Boolean(recentCase)}
            ready={storageReady}
            completed={solvedCases.length}
            onPlay={openCase}
            onArchive={() => openScreen('CASE_SELECT')}
          />
        )}
        {screen === 'HOW_TO_PLAY' && <HowToPlay onStart={() => featuredCase ? openCase(featuredCase, 'clues') : openScreen('CASE_SELECT')} />}
        {screen === 'LEVEL_SELECT' && (
          <LevelSelect solvedCases={solvedCases} selectedLevel={selectedLevel} onSelect={level => openScreen('CASE_SELECT', level)} />
        )}
        {screen === 'CASE_SELECT' && (
          <CaseSelect
            level={selectedLevel} solvedCases={solvedCases} openIds={openIds}
            onLevels={() => openScreen('LEVEL_SELECT')} onPlay={openCase}
          />
        )}
        {navigation.screen === 'GAME' && selectedCase && caseEntry && (
          <GamePlay
            key={selectedCase.id}
            levelData={selectedCase}
            initialEntry={caseEntry}
            view={navigation.view}
            onViewChange={openCaseView}
            isSolved={solvedCases.includes(selectedCase.id)}
            onSolve={completeCase}
            onNext={followingCase ? () => openCase(followingCase) : undefined}
            onArchive={() => openScreen('CASE_SELECT')}
          />
        )}
        {screen === 'SETTINGS' && <SettingsScreen onSetProgress={setProgress} />}
      </main>

      {screen !== 'GAME' && (
        <nav className="mp-nav" aria-label="เมนูหลัก">
          <div className="mp-nav-inner">
            <button type="button" onClick={() => openScreen('MENU')} aria-current={screen === 'MENU' ? 'page' : undefined}>
              <i className="fa-solid fa-house" aria-hidden="true" /><span>หน้าหลัก</span>
            </button>
            <button type="button" onClick={() => openScreen('CASE_SELECT')} aria-current={screen === 'CASE_SELECT' || screen === 'LEVEL_SELECT' ? 'page' : undefined}>
              <i className="fa-solid fa-folder-open" aria-hidden="true" /><span>แฟ้มคดี</span>
            </button>
            <button type="button" onClick={() => featuredCase && openCase(featuredCase, 'grid')} disabled={!storageReady || !featuredCase}>
              <i className="fa-solid fa-book-open" aria-hidden="true" /><span>สมุดนักสืบ</span>
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}
