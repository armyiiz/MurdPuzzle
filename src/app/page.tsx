'use client';

import { useEffect, useLayoutEffect, useState } from 'react';
import type { LevelData, ScreenState } from '../types/level';
import { caseCatalog, isCaseAvailable } from '../data/allCases';
import { findOpenInvestigations, readCaseProgress, readCompletedCases, writeCompletedCases } from '../data/caseProgress';
import { MainMenu } from '../components/screens/MainMenu';
import { SettingsScreen } from '../components/screens/SettingsScreen';
import { HowToPlay } from '../components/screens/HowToPlay';
import { LevelSelect } from '../components/screens/LevelSelect';
import { CaseSelect } from '../components/screens/CaseSelect';
import { GamePlay } from '../components/screens/GamePlay';

type OpenCase = {
  data: LevelData;
  entry: ReturnType<typeof readCaseProgress>;
  view: 'clues' | 'grid';
};

export default function Home() {
  const [screen, setScreen] = useState<ScreenState>('MENU');
  const [selectedLevel, setSelectedLevel] = useState(1);
  const [selectedCase, setSelectedCase] = useState<OpenCase | null>(null);
  const [solvedCases, setSolvedCases] = useState<string[]>([]);
  const [openIds, setOpenIds] = useState<string[]>([]);
  const [storageReady, setStorageReady] = useState(false);
  const [storageError, setStorageError] = useState(false);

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

  function openCase(caseData: LevelData, forcedView?: OpenCase['view']) {
    if (!isCaseAvailable(caseData.id, solvedCases)) return;
    const entry = readCaseProgress(caseData.id);
    setSelectedLevel(caseData.difficulty);
    setSelectedCase({ data: caseData, entry, view: forcedView ?? entry.progress.view });
    setScreen('GAME');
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
    if (screen === 'GAME' || screen === 'LEVEL_SELECT') setScreen('CASE_SELECT');
    else setScreen('MENU');
  }

  const followingCase = selectedCase ? caseCatalog[caseCatalog.indexOf(selectedCase.data) + 1] : undefined;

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
            <button type="button" className="mp-brand" onClick={() => setScreen('MENU')} aria-label="หน้าหลัก MurdPuzzle">
              <span className="mp-brand-icon"><i className="fa-solid fa-magnifying-glass" aria-hidden="true" /></span>
              <span>MurdPuzzle</span>
            </button>
          </div>
          <div className="mp-topbar-actions">
            <button type="button" className="mp-icon-button" onClick={() => setScreen('HOW_TO_PLAY')} aria-label="วิธีเล่น" title="วิธีเล่น" aria-current={screen === 'HOW_TO_PLAY' ? 'page' : undefined}>
              <i className="fa-solid fa-circle-question" aria-hidden="true" />
            </button>
            <button type="button" className="mp-icon-button" onClick={() => setScreen('SETTINGS')} aria-label="ตั้งค่า" title="ตั้งค่า" aria-current={screen === 'SETTINGS' ? 'page' : undefined}>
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
            onArchive={() => setScreen('CASE_SELECT')}
          />
        )}
        {screen === 'HOW_TO_PLAY' && <HowToPlay onStart={() => featuredCase ? openCase(featuredCase, 'clues') : setScreen('CASE_SELECT')} />}
        {screen === 'LEVEL_SELECT' && (
          <LevelSelect solvedCases={solvedCases} selectedLevel={selectedLevel} onSelect={level => {
            setSelectedLevel(level);
            setScreen('CASE_SELECT');
          }} />
        )}
        {screen === 'CASE_SELECT' && (
          <CaseSelect
            level={selectedLevel} solvedCases={solvedCases} openIds={openIds}
            onLevels={() => setScreen('LEVEL_SELECT')} onPlay={openCase}
          />
        )}
        {screen === 'GAME' && selectedCase && (
          <GamePlay
            key={selectedCase.data.id}
            levelData={selectedCase.data}
            initialEntry={selectedCase.entry}
            startView={selectedCase.view}
            isSolved={solvedCases.includes(selectedCase.data.id)}
            onSolve={completeCase}
            onNext={followingCase ? () => openCase(followingCase) : undefined}
            onArchive={() => setScreen('CASE_SELECT')}
          />
        )}
        {screen === 'SETTINGS' && <SettingsScreen onSetProgress={setProgress} />}
      </main>

      {screen !== 'GAME' && (
        <nav className="mp-nav" aria-label="เมนูหลัก">
          <div className="mp-nav-inner">
            <button type="button" onClick={() => setScreen('MENU')} aria-current={screen === 'MENU' ? 'page' : undefined}>
              <i className="fa-solid fa-house" aria-hidden="true" /><span>หน้าหลัก</span>
            </button>
            <button type="button" onClick={() => setScreen('CASE_SELECT')} aria-current={screen === 'CASE_SELECT' || screen === 'LEVEL_SELECT' ? 'page' : undefined}>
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
