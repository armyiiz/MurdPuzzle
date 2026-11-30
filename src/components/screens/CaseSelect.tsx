import { useState } from 'react';
import type { LevelData } from '../../types/level';
import { allCases, caseCatalog, caseLevels, caseNumber, caseTitle, isCaseAvailable } from '../../data/allCases';

type Filter = 'all' | 'available' | 'solved';

type CaseSelectProps = {
  level: number;
  solvedCases: string[];
  openIds: string[];
  onLevels: () => void;
  onPlay: (caseData: LevelData) => void;
};

const filters: { id: Filter; label: string }[] = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: 'available', label: 'เปิดได้' },
  { id: 'solved', label: 'ปิดแล้ว' },
];

export function CaseSelect({ level, solvedCases, openIds, onLevels, onPlay }: CaseSelectProps) {
  const [filter, setFilter] = useState<Filter>('all');
  const cases = allCases[level] ?? [];
  const done = cases.filter(caseData => solvedCases.includes(caseData.id)).length;
  const availableCases = cases.filter(caseData => {
    if (filter === 'solved') return solvedCases.includes(caseData.id);
    if (filter === 'available') return !solvedCases.includes(caseData.id) && isCaseAvailable(caseData.id, solvedCases);
    return true;
  });
  const name = caseLevels.find(item => item.id === level)?.title;

  return (
    <section className="mp-archive">
      <p className="mp-kicker">ระดับ {level} <span aria-hidden="true" /> {name}</p>
      <h1>แฟ้มคดีทั้งหมด</h1>
      <div className="mp-archive-controls">
        <span>ปิดแล้ว {done}/{cases.length} คดี</span>
        <button className="mp-button mp-button-quiet" type="button" onClick={onLevels}>
          <i className="fa-solid fa-layer-group" aria-hidden="true" /> เลือกระดับ
        </button>
      </div>
      <div className="mp-filters" role="group" aria-label="กรองแฟ้มคดี">
        {filters.map(option => (
          <button className="mp-button mp-button-quiet" type="button" key={option.id} aria-pressed={filter === option.id} onClick={() => setFilter(option.id)}>{option.label}</button>
        ))}
      </div>
      <ul className="mp-case-list">
        {availableCases.map(caseData => {
          const solved = solvedCases.includes(caseData.id);
          const available = isCaseAvailable(caseData.id, solvedCases);
          const previous = caseCatalog[caseCatalog.indexOf(caseData) - 1];
          const status = solved ? 'ปิดคดีแล้ว' : openIds.includes(caseData.id) ? 'กำลังสืบ' : available ? 'เปิดแฟ้มได้' : 'ปลดล็อกเมื่อปิดคดี ' + caseNumber(previous.id);
          const contents = (
            <>
              <span className="mp-case-number">{caseNumber(caseData.id)}</span>
              <span className="mp-entry-copy"><strong>{caseTitle(caseData)}</strong><small>{status}</small></span>
              <i className={'fa-solid ' + (solved ? 'fa-check' : available ? 'fa-arrow-right' : 'fa-lock')} aria-hidden="true" />
            </>
          );
          return (
            <li key={caseData.id}>
              {available ? (
                <button className="mp-case-row mp-case-unlocked" type="button" onClick={() => onPlay(caseData)}>{contents}</button>
              ) : <div className="mp-case-row">{contents}</div>}
            </li>
          );
        })}
      </ul>
      {!availableCases.length && <p className="mp-empty">ไม่มีคดีที่ตรงกับตัวกรองนี้</p>}
    </section>
  );
}
