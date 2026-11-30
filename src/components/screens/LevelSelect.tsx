import { allCases, caseLevels, caseNumber, isCaseAvailable } from '../../data/allCases';

type LevelSelectProps = { solvedCases: string[]; selectedLevel: number; onSelect: (level: number) => void };

export function LevelSelect({ solvedCases, selectedLevel, onSelect }: LevelSelectProps) {
  return (
    <section className="mp-levels">
      <h1>เลือกระดับความยาก</h1>
      <ul className="mp-level-list">
        {caseLevels.map(level => {
          const cases = allCases[level.id];
          const available = cases.some(caseData => isCaseAvailable(caseData.id, solvedCases));
          const required = allCases[level.id - 1]?.at(-1);
          const done = cases.filter(caseData => solvedCases.includes(caseData.id)).length;
          return (
            <li key={level.id}>
              <button className="mp-entry mp-level-entry" disabled={!available} type="button" aria-current={level.id === selectedLevel ? 'true' : undefined} onClick={() => onSelect(level.id)}>
                <span className="mp-entry-icon"><i className={'fa-solid ' + level.icon} aria-hidden="true" /></span>
                <span className="mp-entry-copy">
                  <small>ระดับ {level.id}</small>
                  <strong>{level.title}</strong>
                  <small>{level.detail}</small>
                  <span className="mp-level-status">{available ? 'ปิดแล้ว ' + done + '/' + cases.length + ' คดี' : 'ปลดล็อกเมื่อปิดคดี ' + (required ? caseNumber(required.id) : '')}</span>
                </span>
                <i className={'fa-solid ' + (available ? 'fa-chevron-right' : 'fa-lock')} aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
