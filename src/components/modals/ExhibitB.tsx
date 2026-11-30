import exhibitBData from '../../data/ExhibitB.json';
import { CaseDialog } from './CaseDialog';

export function ExhibitB({ onClose }: { onClose: () => void }) {
  const exhibit = exhibitBData.exhibit_b;
  return (
    <CaseDialog title={exhibit.title_th} closeLabel="ปิดเอกสาร Exhibit B" onClose={onClose} wide>
      <p>{exhibit.description}</p>
      <section>
        <h3>จักรราศี</h3>
        <ul className="mp-reference-list">
          {Object.values(exhibit.zodiac_signs).map(sign => (
            <li key={sign.name_en}><span>{sign.symbol}</span><strong>{sign.name_th}</strong><small>{sign.element_th}</small><small>{sign.dates_th}</small></li>
          ))}
        </ul>
      </section>
      <section>
        <h3>สัญลักษณ์การเล่นแร่แปรธาตุ</h3>
        <ul className="mp-reference-list">
          {Object.values(exhibit.alchemical_symbols).map(symbol => (
            <li key={symbol.name_en}><span>{symbol.symbol}</span><strong>{symbol.name_th}</strong></li>
          ))}
        </ul>
      </section>
    </CaseDialog>
  );
}
