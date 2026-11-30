import type { LevelData } from '../../types/level';
import { caseCatalog, caseLevels, caseNumber, caseTitle } from '../../data/allCases';

type MainMenuProps = {
  featuredCase?: LevelData;
  isResume: boolean;
  ready: boolean;
  completed: number;
  onPlay: (caseData: LevelData) => void;
  onArchive: () => void;
};

export function MainMenu({ featuredCase, isResume, ready, completed, onPlay, onArchive }: MainMenuProps) {
  const firstCase = featuredCase?.id === 'case_01';
  const title = featuredCase ? caseTitle(featuredCase) : '';
  const level = caseLevels.find(item => item.id === featuredCase?.difficulty);

  return (
    <div className="mp-home">
      <h1>แฟ้มคดีปริศนา</h1>
      {featuredCase ? (
        <article className={firstCase ? 'mp-hero mp-hero-hollywood' : 'mp-hero'}>
          <div className="mp-hero-copy">
            <p className="mp-kicker">คดี {caseNumber(featuredCase.id)} <span aria-hidden="true" /> {level?.title}</p>
            <h2>{firstCase ? <>คดีฆาตกรรม<br />กลางฮอลลีวูด</> : title}</h2>
            <button className="mp-button mp-button-gold" type="button" disabled={!ready} onClick={() => onPlay(featuredCase)}>
              {isResume ? 'สืบคดีต่อ' : firstCase ? 'เริ่มคดีแรก' : 'เปิดคดีถัดไป'}
              <i className="fa-solid fa-arrow-right" aria-hidden="true" />
            </button>
          </div>
          {firstCase ? (
            <div className="mp-hero-scene" role="img" aria-label="คฤหาสน์ในฮอลลีวูดฮิลส์ยามค่ำ" />
          ) : (
            <div className="mp-hero-file" aria-hidden="true"><i className="fa-solid fa-folder-open" /></div>
          )}
        </article>
      ) : (
        <div className="mp-panel mp-finished">
          <strong>ปิดครบ {caseCatalog.length} คดีแล้ว</strong>
          <p>เปิดแฟ้มเพื่อกลับไปทบทวนคดีที่เคยสืบได้ทุกเมื่อ</p>
        </div>
      )}

      <button className="mp-entry" type="button" onClick={onArchive}>
        <span className="mp-entry-icon"><i className="fa-solid fa-folder-open" aria-hidden="true" /></span>
        <span className="mp-entry-copy">
          <strong>แฟ้มคดีทั้งหมด</strong>
          <small>{completed ? 'ปิดแล้ว ' + completed + ' จาก ' + caseCatalog.length + ' คดี' : caseCatalog.length + ' คดี · ' + caseLevels.length + ' ระดับความยาก'}</small>
        </span>
        <i className="fa-solid fa-chevron-right" aria-hidden="true" />
      </button>
    </div>
  );
}
