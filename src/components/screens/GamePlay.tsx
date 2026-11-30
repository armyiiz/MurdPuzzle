import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import type { LevelData, Profiles } from '../../types/level';
import { caseLevels, caseNumber, caseTitle } from '../../data/allCases';
import { readCaseProgress, writeCaseProgress } from '../../data/caseProgress';
import type { AccusationDraft, CaseProgress } from '../../data/caseProgress';
import { useGameLogic } from '../../hooks/useGameLogic';
import { extractEmojiAndText, getIconClass } from '../../utils/emojiHelper';
import { LogicGrid } from '../LogicGrid';
import { ExhibitB } from '../modals/ExhibitB';
import { ExhibitC } from '../modals/ExhibitC';
import { ExhibitD } from '../modals/ExhibitD';
import { Decrypter } from '../modals/Decrypter';
import { ProfileModal } from '../modals/ProfileModal';
import { CaseDialog } from '../modals/CaseDialog';

const accusationFields = [
  { key: 'suspect', category: 'suspects', label: 'คนร้าย' },
  { key: 'weapon', category: 'weapons', label: 'อาวุธ' },
  { key: 'location', category: 'locations', label: 'สถานที่' },
  { key: 'motive', category: 'motives', label: 'แรงจูงใจ' },
] as const;

const testimonyLabels = ['สถานะ ?', '✓ พูดจริง', '× โกหก'];
const starterHints: Record<string, string[]> = {
  case_01: [
    'เริ่มจากเบาะแสข้อ 02 ค่ะ มีคนหนึ่งถูกระบุพร้อมวัตถุที่ถืออยู่ ลองหาสองชื่อนี้ในตาราง',
    'เบาะแสข้อ 01 พูดถึงออรีโอลินกับเจ้าของส้อมในฐานะคนละคน ลองใช้ × ที่คู่ของสองรายการนี้',
    'เทียบเก้าอี้กำมะหยี่สีแดงในข้อ 04 กับรายละเอียดของแต่ละห้อง แล้วดูว่าข้อ 05 บอกสถานที่เกิดเหตุอย่างไร',
  ],
  case_76: [
    'ข้อ 01 และ 02 จับคู่คนกับแรงจูงใจได้ทันที ลงสองคู่นี้ก่อนแล้วค่อยอ่านคำให้การค่ะ',
    'ใช้ข้อ 03 และ 05 หาแรงจูงใจของสองคนที่เหลือ จากนั้นเชื่อมแรงจูงใจที่เจอเข้ากับสถานที่กลางแจ้ง',
    'ถอดรหัสข้อสุดท้ายแล้วเทียบน้ำหนักในแฟ้มอาวุธ ลองสมมติผู้โกหกทีละคนและตรวจว่าคำให้การที่เหลือยังเข้ากับเบาะแสทุกข้อไหม',
  ],
};

const caseReviews: Record<string, string[]> = {
  case_01: [
    'ข้อ 01 และ 02 ตัดส้อมกับท่ออะลูมิเนียมออกจากออรีโอลิน เธอจึงถือเทียนไขหนัก',
    'ข้อ 04 ชี้ว่าออบซิเดียนอยู่ในห้องฉายภาพยนตร์ เพราะแฟ้มสถานที่ระบุว่าห้องนี้มีเบาะกำมะหยี่สีแดง',
    'ข้อ 03 ตัดห้องนอนออกจากคนถือเทียน ออรีโอลินจึงอยู่ในห้องน้ำที่ข้อ 05 ระบุว่าพบศพ',
  ],
  case_76: [
    'ข้อ 01–03 และ 05 ทำให้สตีลเป็นคนที่อยากพิสูจน์ความแข็งแกร่ง จึงอยู่กลางแจ้ง ส่วนแรงจูงใจที่เหลือของแบล็กซ์ตันคือช่วยขายบทภาพยนตร์',
    'เมื่อลองลงกลุ่มคำให้การที่เป็นจริงสามข้อ แบล็กซ์ตันเป็นผู้โกหก มาเรนโกอยู่ที่สตูดิโอกับม้วนฟิล์ม และไม้กอล์ฟอยู่ที่สวน',
    'รหัสข้อ 08 จับคู่เมจิก พาเลซกับอาวุธน้ำหนักปานกลาง เมื่อตัดวัตถุและสถานที่ของสามคนอื่นออก คู่ที่เหลือคือแบล็กซ์ตันกับถ้วยรางวัล',
  ],
};

type ProfileName = keyof Profiles;
type View = CaseProgress['view'];
type ProgressUpdate = Partial<Omit<CaseProgress, 'updatedAt'>>;
type Feedback = 'idle' | 'wrong' | 'solved' | 'unsaved';
type Evidence = { text: string; person?: string; testimonyIndex?: number };

type GamePlayProps = {
  levelData: LevelData;
  initialEntry: ReturnType<typeof readCaseProgress>;
  view: View;
  onViewChange: (view: View) => void;
  isSolved: boolean;
  onSolve: (id: string) => boolean;
  onNext?: () => void;
  onArchive: () => void;
};

function TestimonyMark({ state, onClick }: { state: number; onClick: () => void }) {
  return <button className="mp-button mp-button-quiet mp-testimony-mark" data-testimony={state} type="button" onClick={onClick}>{testimonyLabels[state]}</button>;
}

export function GamePlay({ levelData, initialEntry, view, onViewChange, isSolved, onSolve, onNext, onArchive }: GamePlayProps) {
  const [progress, setProgress] = useState(initialEntry.progress);
  const latest = useRef(initialEntry.progress);
  const [saveStatus, setSaveStatus] = useState(initialEntry.status);
  const activeView = useRef(view);
  const scrollPosition = useRef(initialEntry.progress.readerScroll);
  const readerTitle = useRef<HTMLHeadingElement>(null);
  const notebookTitle = useRef<HTMLHeadingElement>(null);
  const evidenceDetails = useRef<HTMLDetailsElement>(null);
  const evidenceTrigger = useRef<HTMLButtonElement>(null);
  const result = useRef<HTMLDivElement>(null);
  const report = useRef<HTMLHeadingElement>(null);
  const [activeTab, setActiveTab] = useState<ProfileName>('suspects');
  const [selectedProfileIndex, setSelectedProfileIndex] = useState<number | null>(null);
  const [tool, setTool] = useState<'exhibit' | 'cipher' | null>(null);
  const [cipherInput, setCipherInput] = useState('');
  const [manualCopy, setManualCopy] = useState('');
  const [copyStatus, setCopyStatus] = useState<'case' | 'grid' | null>(null);
  const [feedback, setFeedback] = useState<Feedback>('idle');
  const [hintCount, setHintCount] = useState(0);
  const [evidenceFloating, setEvidenceFloating] = useState(false);

  const number = caseNumber(levelData.id);
  const title = caseTitle(levelData);
  const level = caseLevels.find(item => item.id === levelData.difficulty);
  const evidence: Evidence[] = [
    ...levelData.clues.map(text => ({ text })),
    ...(levelData.testimonies ?? []).map((item, testimonyIndex) => ({ text: item.statement, person: item.suspect, testimonyIndex })),
  ];
  const evidenceIndex = Math.max(0, Math.min(progress.clueIndex, evidence.length - 1));
  const selectedEvidence = evidence[evidenceIndex];
  const fields = accusationFields.flatMap(field => {
    const category = levelData.categories.find(item => item.id === field.category);
    return category ? [{ ...field, choices: category.items }] : [];
  });
  const profiles = levelData.profiles;
  const profileCategories = levelData.categories.filter(category => profiles?.[category.id as ProfileName]?.length);
  const exhibitName = ['','', 'คู่มือ Exhibit B', 'หลักฐาน Exhibit C', 'แผนผัง Exhibit D'][levelData.difficulty];
  const hints = starterHints[levelData.id] ?? [
    'มองหาเบาะแสที่เอ่ยถึงสองรายการตรง ๆ ก่อนค่ะ ลง ✓ เมื่อทั้งสองเป็นคู่กัน หรือลง × เมื่อเป็นคนละคู่',
    'ถ้าเบาะแสระบุลักษณะ เช่น น้ำหนัก วัสดุ หรือตำแหน่งในร่ม เปิดแฟ้มรายละเอียดแล้วตัดรายการที่ไม่ตรงออกทีละตัว',
    levelData.testimonies?.length
      ? 'ลองตั้งสมมติฐานว่าผู้ต้องสงสัยคนหนึ่งโกหก แล้วตรวจว่าคำให้การของคนอื่นยังเข้ากับตารางทุกคู่ไหม'
      : 'ลองเทียบแถวและคอลัมน์ที่เหลือช่องว่างเพียงช่องเดียว จากนั้นใช้คู่ที่ได้ไปเติมในตารางหมวดอื่น',
  ];

  const commit = useCallback((update: ProgressUpdate) => {
    const nextUpdate = { view: activeView.current, ...update };
    const next = { ...latest.current, ...nextUpdate };
    latest.current = next;
    setProgress(next);
    const saved = writeCaseProgress(levelData.id, nextUpdate);
    setSaveStatus(saved ? 'saved' : 'error');
  }, [levelData.id]);

  const board = useGameLogic(levelData.categories, initialEntry.progress.gridState, gridState => commit({ gridState }));

  useLayoutEffect(() => {
    const viewChanged = activeView.current !== view;
    activeView.current = view;
    window.scrollTo({ top: view === 'clues' ? scrollPosition.current : 0, behavior: 'instant' });
    if (!viewChanged) return;

    const heading = view === 'clues' ? readerTitle.current : notebookTitle.current;
    heading?.focus({ preventScroll: true });
    const update = { view, readerScroll: scrollPosition.current };
    latest.current = { ...latest.current, ...update };
    const saved = writeCaseProgress(levelData.id, update);
    const timer = window.setTimeout(() => {
      setSaveStatus(saved ? 'saved' : 'error');
      if (view === 'clues') setEvidenceFloating(false);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [levelData.id, view]);

  useEffect(() => {
    if (view !== 'clues') return;
    let timer: number | undefined;

    function saveScroll(notify: boolean) {
      window.clearTimeout(timer);
      const readerScroll = scrollPosition.current;
      if (readerScroll === latest.current.readerScroll) return;
      if (notify) commit({ readerScroll });
      else {
        latest.current = { ...latest.current, readerScroll };
        writeCaseProgress(levelData.id, { readerScroll });
      }
    }

    function onScroll() {
      if (activeView.current !== 'clues') return;
      scrollPosition.current = Math.max(0, Math.round(window.scrollY));
      window.clearTimeout(timer);
      timer = window.setTimeout(() => saveScroll(true), 320);
    }

    function onPageHide() { saveScroll(false); }
    function onVisibility() { if (document.visibilityState === 'hidden') saveScroll(false); }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pagehide', onPageHide);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pagehide', onPageHide);
      document.removeEventListener('visibilitychange', onVisibility);
      saveScroll(false);
    };
  }, [commit, levelData.id, view]);

  function changeView(nextView: View) {
    if (nextView === view) return;
    if (view === 'clues') {
      scrollPosition.current = Math.max(0, Math.round(window.scrollY));
    }
    onViewChange(nextView);
  }

  function changeTestimony(index: number) {
    const states = latest.current.testimonyStates;
    commit({ testimonyStates: { ...states, [index]: ((states[index] ?? 0) + 1) % testimonyLabels.length } });
  }

  function changeDraft(key: keyof AccusationDraft, value: string) {
    commit({ accusationDraft: { ...latest.current.accusationDraft, [key]: value } });
    setFeedback('idle');
  }

  function checkAnswer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const correct = fields.every(field => progress.accusationDraft[field.key] === levelData.correct_accusation[field.key]);
    setFeedback(correct ? onSolve(levelData.id) ? 'solved' : 'unsaved' : 'wrong');
    requestAnimationFrame(() => result.current?.focus());
  }

  function openProfile(category: ProfileName, index: number) {
    setActiveTab(category);
    setSelectedProfileIndex(index);
  }

  function showEvidence(index: number) {
    if (index >= 0 && index < evidence.length) commit({ clueIndex: index });
  }

  function toggleEvidenceSheet() {
    if (evidenceFloating) {
      setEvidenceFloating(false);
      evidenceTrigger.current?.focus({ preventScroll: true });
      return;
    }
    if (evidenceDetails.current) evidenceDetails.current.open = true;
    setEvidenceFloating(true);
    requestAnimationFrame(() => evidenceDetails.current?.querySelector('summary')?.focus({ preventScroll: true }));
  }

  async function copyForAssistant(kind: 'case' | 'grid') {
    const lines: string[] = [levelData.level_name];
    if (kind === 'case') {
      lines.push(levelData.story_intro);
      levelData.categories.forEach(category => {
        const items = profiles?.[category.id as ProfileName];
        lines.push('', category.name, ...(items?.length ? items.map(item => item.name + ' — ' + item.detail) : category.items));
      });
      lines.push('', ...evidence.map((item, index) => (index + 1) + '. ' + (item.person ? item.person + ': ' : '') + item.text));
      if (levelData.testimonies?.length) lines.push('ในคำให้การมีเพียงคนร้ายที่โกหก ส่วนเบาะแสเชื่อถือได้');
      lines.push('', 'ช่วยชี้เบาะแสหรือขั้นตอนถัดไปทีละขั้น โดยไม่เฉลยคนร้ายหรือสรุปคำตอบให้ฉัน');
    } else {
      levelData.categories.forEach((row, index) => {
        for (const column of levelData.categories.slice(index + 1)) {
          lines.push('', row.name + ' / ' + column.name);
          for (const item of row.items) {
            const marked = column.items.flatMap(other => {
              const state = board.getCellState(row, column, item, other);
              return state !== 'empty' && state !== 'A' ? [state + ' ' + other] : [];
            });
            if (marked.length) lines.push(item + ': ' + marked.join(', '));
          }
        }
      });
    }

    const text = lines.join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopyStatus(kind);
    } catch {
      setManualCopy(text);
    }
  }

  const exhibitButton = exhibitName && (
    <button className="mp-button mp-button-quiet" type="button" onClick={() => setTool('exhibit')}>
      <i className="fa-solid fa-book-open" aria-hidden="true" />{exhibitName}
    </button>
  );

  return (
    <div className="mp-game">
      <article className="mp-reader" hidden={view !== 'clues'}>
        <header className="mp-reader-intro">
          <p className="mp-kicker">คดี {number} <span aria-hidden="true" /> {level?.title}</p>
          <h1 ref={readerTitle} tabIndex={-1}>{title}</h1>
          {isSolved && <p className="mp-solved-tag"><i className="fa-solid fa-check" aria-hidden="true" /> ปิดคดีแล้ว</p>}
          <p className="mp-story">{levelData.story_intro}</p>
        </header>
        <button className="mp-button mp-button-primary mp-reader-launch" type="button" onClick={() => changeView('grid')}>
          <i className="fa-solid fa-book-open" aria-hidden="true" /> เปิดสมุดนักสืบ <i className="fa-solid fa-arrow-right mp-push" aria-hidden="true" />
        </button>
        {saveStatus === 'error' && <p className="mp-save-error" role="status">บันทึกไม่ได้ในเครื่องนี้ ความคืบหน้าอาจหายเมื่อปิดเกม</p>}

        <section className="mp-reader-section" aria-labelledby="mp-clue-heading">
          <div className="mp-section-heading"><h2 id="mp-clue-heading">เบาะแส</h2><small>{levelData.clues.length} ข้อ</small></div>
          {exhibitButton}
          <ol className="mp-clues">
            {levelData.clues.map((clue, index) => (
              <li key={index}><span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span><p>{clue}</p></li>
            ))}
          </ol>
        </section>

        {!!levelData.testimonies?.length && (
          <section className="mp-reader-section" aria-labelledby="mp-testimony-heading">
            <div className="mp-section-heading"><h2 id="mp-testimony-heading">คำให้การ</h2><small>{levelData.testimonies.length} คน</small></div>
            <ul className="mp-testimony-list">
              {levelData.testimonies.map((item, index) => (
                <li key={index}>
                  <span>{item.suspect}</span><TestimonyMark state={progress.testimonyStates[index] ?? 0} onClick={() => changeTestimony(index)} />
                  <blockquote>{item.statement}</blockquote>
                </li>
              ))}
            </ul>
          </section>
        )}

        {!!profileCategories.length && (
          <details className="mp-disclosure mp-profile-disclosure">
            <summary><i className="fa-solid fa-address-card" aria-hidden="true" /> แฟ้มบุคคลและวัตถุ <i className="fa-solid fa-chevron-down mp-push" aria-hidden="true" /></summary>
            <div className="mp-disclosure-body">
              <div className="mp-filters mp-profile-tabs" role="group" aria-label="หมวดหมู่แฟ้ม">
                {profileCategories.map(category =>
                  <button className="mp-button mp-button-quiet" type="button" key={category.id} aria-pressed={activeTab === category.id} onClick={() => setActiveTab(category.id as ProfileName)}>{category.name}</button>,
                )}
              </div>
              <ul className="mp-profiles">
                {(profiles?.[activeTab] ?? []).map((item, index) => (
                  <li key={item.name}>
                    <button className="mp-button mp-button-quiet mp-profile" type="button" onClick={() => openProfile(activeTab, index)}>
                      <i className={getIconClass(activeTab, item.name)} aria-hidden="true" />
                      <span>{extractEmojiAndText(item.name).text}</span>
                      <i className="fa-solid fa-chevron-right mp-push" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </details>
        )}

        <section className="mp-report mp-panel" aria-labelledby="mp-report-title">
          <h2 ref={report} id="mp-report-title" tabIndex={-1}>สรุปรูปคดี</h2>
          <form onSubmit={checkAnswer}>
            <div className="mp-report-fields">
              {fields.map(field => (
                <label key={field.key}>{field.label}
                  <select required value={field.choices.includes(progress.accusationDraft[field.key]) ? progress.accusationDraft[field.key] : ''} onChange={event => changeDraft(field.key, event.target.value)}>
                    <option value="">เลือก{field.label}</option>
                    {field.choices.map(choice => <option key={choice} value={choice}>{choice}</option>)}
                  </select>
                </label>
              ))}
            </div>
            <button className="mp-button mp-button-primary" type="submit">ตรวจคำตอบ</button>
          </form>

          {feedback !== 'idle' && (
            <div ref={result} tabIndex={-1} className={'mp-result ' + (feedback === 'wrong' ? 'mp-result-wrong' : 'mp-result-solved')} role="status">
              {feedback === 'wrong' ? (
                <>
                  <strong>ข้อสรุปยังไม่ตรงกับหลักฐาน</strong>
                  <p>ลองทบทวนเบาะแสอีกครั้ง คำตอบที่เลือกไว้ยังอยู่ครบค่ะ</p>
                  <button className="mp-button mp-button-quiet" type="button" onClick={() => changeView('grid')}>กลับไปดูสมุด</button>
                </>
              ) : (
                <>
                  <div className="mp-seal"><i className="fa-solid fa-check" aria-hidden="true" /> ปิดคดีแล้ว</div>
                  <h3>{title}</h3>
                  {feedback === 'unsaved' && <p>คำตอบถูกต้อง แต่เครื่องนี้บันทึกการปิดคดีไม่สำเร็จ</p>}
                  <dl className="mp-result-answer">
                    {fields.map(field => <div key={field.key}><dt>{field.label}</dt><dd>{levelData.correct_accusation[field.key]}</dd></div>)}
                  </dl>
                  {!!caseReviews[levelData.id]?.length && (
                    <details className="mp-disclosure">
                      <summary>ทบทวนเหตุผล <i className="fa-solid fa-chevron-down mp-push" aria-hidden="true" /></summary>
                      <ol className="mp-review-list">{caseReviews[levelData.id].map(step => <li key={step}>{step}</li>)}</ol>
                    </details>
                  )}
                  <div className="mp-result-actions">
                    {onNext && <button className="mp-button mp-button-primary" type="button" onClick={onNext}>เปิดคดีถัดไป <i className="fa-solid fa-arrow-right" aria-hidden="true" /></button>}
                    <button className="mp-button mp-button-quiet" type="button" onClick={onArchive}>กลับแฟ้มคดี</button>
                  </div>
                </>
              )}
            </div>
          )}
        </section>

        <div className="mp-reader-dock">
          <button className="mp-button mp-button-quiet" type="button" onClick={() => {
            report.current?.scrollIntoView({ block: 'start' });
            report.current?.focus({ preventScroll: true });
          }}><i className="fa-solid fa-clipboard-check" aria-hidden="true" /> สรุปคดี</button>
          <button className="mp-button mp-button-primary" type="button" onClick={() => changeView('grid')}><i className="fa-solid fa-book-open" aria-hidden="true" /> สมุดนักสืบ</button>
        </div>
      </article>

      <section className="mp-notebook" hidden={view !== 'grid'} aria-labelledby="mp-notebook-title">
        <div className="mp-notebook-top">
          <div>
            <p className="mp-kicker">คดี {number}</p>
            <h1 id="mp-notebook-title" ref={notebookTitle} tabIndex={-1}>สมุดนักสืบ</h1>
          </div>
          <div className="mp-notebook-actions">
            {selectedEvidence && <button type="button" className="mp-button mp-button-quiet mp-evidence-trigger" ref={evidenceTrigger} aria-expanded={evidenceFloating} aria-controls="mp-notebook-evidence" onClick={toggleEvidenceSheet}><i className="fa-solid fa-list" aria-hidden="true" /> เบาะแส</button>}
            <button className="mp-icon-button" type="button" disabled={!board.canUndo} aria-label="ย้อนการลงเครื่องหมาย" onClick={board.undo}>
              <i className="fa-solid fa-rotate-left" aria-hidden="true" />
            </button>
          </div>
        </div>
        <div className="mp-notebook-bar">
          <button className="mp-button mp-button-text" type="button" onClick={() => changeView('clues')}><i className="fa-solid fa-arrow-left" aria-hidden="true" /> กลับไปอ่านคดี</button>
          <small className={saveStatus === 'error' ? 'mp-save-error' : ''} role="status">
            {saveStatus === 'saved' ? 'บันทึกแล้ว' : saveStatus === 'error' ? 'บันทึกไม่ได้ในเครื่องนี้' : ''}
          </small>
        </div>
        <div className="mp-notebook-workspace">
          <LogicGrid categories={levelData.categories} getCellState={board.getCellState} markCell={board.markCell} />
          <aside className="mp-notebook-side" aria-label="เบาะแสและเครื่องมือ">
            {selectedEvidence && (
              <div id="mp-notebook-evidence" className={evidenceFloating ? 'mp-evidence-sheet mp-evidence-floating' : 'mp-evidence-sheet'} onKeyDown={event => {
                if (event.key === 'Escape' && evidenceFloating) toggleEvidenceSheet();
              }}>
                <details className="mp-disclosure" ref={evidenceDetails} open>
                  <summary><i className="fa-solid fa-list" aria-hidden="true" /> เบาะแสข้างตาราง <i className="fa-solid fa-chevron-down mp-push" aria-hidden="true" /></summary>
                  <div className="mp-disclosure-body">
                    <div className="mp-clue-pager">
                      <button className="mp-icon-button" type="button" aria-label="หลักฐานก่อนหน้า" disabled={evidenceIndex === 0} onClick={() => showEvidence(evidenceIndex - 1)}><i className="fa-solid fa-chevron-left" aria-hidden="true" /></button>
                      <span>{selectedEvidence.person ? 'คำให้การ' : 'เบาะแส'} {evidenceIndex + 1} จาก {evidence.length}</span>
                      <button className="mp-icon-button" type="button" aria-label="หลักฐานถัดไป" disabled={evidenceIndex === evidence.length - 1} onClick={() => showEvidence(evidenceIndex + 1)}><i className="fa-solid fa-chevron-right" aria-hidden="true" /></button>
                    </div>
                    <div className="mp-evidence-copy" aria-live="polite">
                      {selectedEvidence.person && <strong>{selectedEvidence.person}</strong>}
                      <p>{selectedEvidence.text}</p>
                    </div>
                    {selectedEvidence.testimonyIndex !== undefined && (
                      <TestimonyMark state={progress.testimonyStates[selectedEvidence.testimonyIndex] ?? 0} onClick={() => {
                        if (selectedEvidence.testimonyIndex !== undefined) changeTestimony(selectedEvidence.testimonyIndex);
                      }} />
                    )}
                  </div>
                </details>
                {evidenceFloating && <button type="button" className="mp-icon-button mp-evidence-close" aria-label="ปิดแถบเบาะแส" onClick={toggleEvidenceSheet}><i className="fa-solid fa-xmark" aria-hidden="true" /></button>}
              </div>
            )}

            <details className="mp-disclosure">
              <summary><i className="fa-solid fa-lightbulb" aria-hidden="true" /> คำใบ้จากอลิซ <i className="fa-solid fa-chevron-down mp-push" aria-hidden="true" /></summary>
              <div className="mp-disclosure-body mp-hints">
                {hintCount > 0 && <ol aria-live="polite">{hints.slice(0, hintCount).map(hint => <li key={hint}>{hint}</li>)}</ol>}
                <button className="mp-button mp-button-quiet" type="button" disabled={hintCount === hints.length} onClick={() => setHintCount(hintCount + 1)}>{hintCount === 0 ? 'ขอคำใบ้' : hintCount === hints.length ? 'อ่านคำใบ้ครบแล้ว' : 'ดูคำใบ้ถัดไป'}</button>
              </div>
            </details>

            <details className="mp-disclosure">
              <summary><i className="fa-solid fa-note-sticky" aria-hidden="true" /> โน้ตคดี <i className="fa-solid fa-chevron-down mp-push" aria-hidden="true" /></summary>
              <div className="mp-disclosure-body">
                <textarea rows={4} aria-label="โน้ตคดี" placeholder="จดสมมติฐานหรือคู่ที่อยากกลับมาตรวจ…" value={progress.notes} onChange={event => commit({ notes: event.target.value })} />
              </div>
            </details>

            <details className="mp-disclosure">
              <summary><i className="fa-solid fa-toolbox" aria-hidden="true" /> เครื่องมือและแฟ้ม <i className="fa-solid fa-chevron-down mp-push" aria-hidden="true" /></summary>
              <div className="mp-disclosure-body mp-tools">
                <button className="mp-button mp-button-quiet" type="button" onClick={() => setTool('cipher')}>ถอดรหัส</button>
                {exhibitButton}
                {profileCategories.map(category => <button className="mp-button mp-button-quiet" key={category.id} type="button" onClick={() => openProfile(category.id as ProfileName, 0)}>{category.name}</button>)}
                <button className="mp-button mp-button-quiet" type="button" onClick={() => copyForAssistant('case')}>{copyStatus === 'case' ? 'คัดลอกคดีแล้ว' : 'คัดลอกข้อมูลคดี'}</button>
                <button className="mp-button mp-button-quiet" type="button" onClick={() => copyForAssistant('grid')}>{copyStatus === 'grid' ? 'คัดลอกตารางแล้ว' : 'คัดลอกตาราง'}</button>
                <button className="mp-button mp-button-quiet" type="button" disabled={!board.hasMarks} onClick={board.resetGrid}>ล้างตาราง</button>
              </div>
            </details>
          </aside>
        </div>
      </section>

      {selectedProfileIndex !== null && profiles && (
        <ProfileModal profiles={profiles} activeTab={activeTab} selectedProfileIndex={selectedProfileIndex} setSelectedProfileIndex={setSelectedProfileIndex} />
      )}
      {tool === 'exhibit' && levelData.difficulty === 2 && <ExhibitB onClose={() => setTool(null)} />}
      {tool === 'exhibit' && levelData.difficulty === 3 && <ExhibitC onClose={() => setTool(null)} />}
      {tool === 'exhibit' && levelData.difficulty === 4 && <ExhibitD onClose={() => setTool(null)} />}
      {tool === 'cipher' && <Decrypter onClose={() => setTool(null)} cipherInput={cipherInput} setCipherInput={setCipherInput} />}

      {manualCopy && (
        <CaseDialog title="คัดลอกด้วยตนเอง" onClose={() => setManualCopy('')}>
          <textarea aria-label="ข้อความสำหรับคัดลอก" rows={8} value={manualCopy} readOnly onFocus={event => event.currentTarget.select()} />
        </CaseDialog>
      )}
    </div>
  );
}
