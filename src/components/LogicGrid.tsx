import { useState } from 'react';
import type { CSSProperties } from 'react';
import type { Category } from '../types/level';
import type { CellState, ManualMark } from '../hooks/useGameLogic';
import { getIconClass } from '../utils/emojiHelper';

type LogicGridProps = {
  categories: Category[];
  getCellState: (row: Category, column: Category, rowItem: string, columnItem: string) => CellState;
  markCell: (row: Category, column: Category, rowItem: string, columnItem: string, mark: ManualMark) => void;
};

const marks: { state: ManualMark; glyph: string; label: string }[] = [
  { state: 'X', glyph: '×', label: 'ตัดออก' },
  { state: 'O', glyph: '✓', label: 'ยืนยัน' },
  { state: '?', glyph: '?', label: 'สงสัย' },
];
const glyphs: Record<CellState, string> = { empty: '', O: '✓', X: '×', '?': '?', A: '−' };
const stateLabels: Record<CellState, string> = {
  empty: 'ยังไม่ระบุ', O: 'ยืนยัน', X: 'ตัดออก', '?': 'สงสัย', A: 'ตัดออกอัตโนมัติ',
};

type GridItem = { category: Category; name: string; groupStart: boolean };
const makeItems = (categories: Category[]): GridItem[] => categories.flatMap(category =>
  category.items.map((name, index) => ({ category, name, groupStart: index === 0 })),
);

export function LogicGrid({ categories, getCellState, markCell }: LogicGridProps) {
  const [mark, setMark] = useState<ManualMark>('X');
  const [zoomed, setZoomed] = useState(false);
  const [selection, setSelection] = useState<{ row: GridItem; column: GridItem } | { item: GridItem } | null>(null);
  const columns = makeItems(categories.slice(1));
  const rowCategories = [categories[0], ...categories.slice(2).reverse()];
  const largeGrid = columns.length > 8;
  const activePair = selection && 'row' in selection ? selection : null;

  function label(item: GridItem) {
    return item.category.name + ': ' + item.name;
  }

  function drawHeading(item: GridItem, scope: 'row' | 'col') {
    return (
      <th key={item.category.id + item.name} scope={scope} className={item.groupStart ? 'mp-grid-heading mp-grid-heading-start' : 'mp-grid-heading'}>
        <button type="button" aria-label={label(item)} title={label(item)} onClick={() => setSelection({ item })}>
          <i className={getIconClass(item.category.id, item.name)} aria-hidden="true" />
        </button>
      </th>
    );
  }

  let selectionText = 'แตะหัวแถวหรือช่องเพื่อดูชื่อ';
  if (selection && 'row' in selection) {
    const { row, column } = selection;
    selectionText = row.name + ' กับ ' + column.name + ' · ' + stateLabels[getCellState(row.category, column.category, row.name, column.name)];
  } else if (selection) {
    selectionText = label(selection.item);
  }

  return (
    <div className="mp-logic">
      {largeGrid && (
        <div className="mp-grid-toolbar">
          <span>{zoomed ? 'เลื่อนตารางเพื่อดูทุกคู่' : 'ภาพรวมทุกคู่หมวด'}</span>
          <button className="mp-button mp-button-quiet" type="button" onClick={() => setZoomed(!zoomed)} aria-pressed={zoomed}>
            <i className={zoomed ? 'fa-solid fa-compress' : 'fa-solid fa-expand'} aria-hidden="true" />
            {zoomed ? 'พอดีจอ' : 'ขยายตาราง'}
          </button>
        </div>
      )}
      <div className="mp-grid-card">
        <div className={zoomed ? 'mp-grid-viewport mp-grid-zoom' : 'mp-grid-viewport'} style={{ '--grid-columns': columns.length + 1 } as CSSProperties}>
          <table className="mp-grid-table" aria-label="ตารางตรรกะ">
            <thead>
              <tr>
                <td className="mp-grid-corner"><i className="fa-solid fa-grip" aria-hidden="true" /></td>
                {columns.map(item => drawHeading(item, 'col'))}
              </tr>
            </thead>
            <tbody>
              {rowCategories.flatMap((category, categoryIndex) => {
                const visibleCount = categories.slice(1, categories.length - categoryIndex).reduce((count, item) => count + item.items.length, 0);
                return makeItems([category]).map(row => (
                <tr key={category.id + row.name} className={row.groupStart ? 'mp-grid-row-start' : undefined}>
                  {drawHeading(row, 'row')}
                  {columns.map((column, columnIndex) => {
                    const key = column.category.id + column.name;
                    if (columnIndex >= visibleCount) return <td key={key} className="mp-grid-empty" />;
                    const state = getCellState(row.category, column.category, row.name, column.name);
                    const sameGroup = activePair?.row.category.id === row.category.id && activePair.column.category.id === column.category.id;
                    const selected = sameGroup && activePair.row.name === row.name && activePair.column.name === column.name;
                    const lane = sameGroup &&
                      (activePair.row.name === row.name || activePair.column.name === column.name);
                    return (
                      <td key={key} className={column.groupStart ? 'mp-grid-play mp-grid-group-start' : 'mp-grid-play'}>
                        <button
                          type="button"
                          data-mark={state}
                          data-pair-selected={selected || undefined}
                          data-lane={lane || undefined}
                          aria-label={label(row) + ' กับ ' + label(column) + ' · ' + stateLabels[state]}
                          onClick={event => {
                            const cell = event.currentTarget;
                            setSelection({ row, column });
                            if (largeGrid && !zoomed && cell.clientWidth < 24) {
                              setZoomed(true);
                              requestAnimationFrame(() => cell.scrollIntoView({ block: 'nearest', inline: 'nearest' }));
                              return;
                            }
                            markCell(row.category, column.category, row.name, column.name, mark);
                          }}
                        >{glyphs[state]}</button>
                      </td>
                    );
                  })}
                </tr>
                ));
              })}
            </tbody>
          </table>
        </div>
        <p className="mp-grid-selection" aria-live="polite">{selectionText}</p>
      </div>
      <div className="mp-mark-picker" role="group" aria-label="เลือกเครื่องหมาย">
        {marks.map(option => (
          <button className="mp-button mp-button-quiet" key={option.state} type="button" aria-pressed={mark === option.state} onClick={() => setMark(option.state)}>
            <b aria-hidden="true">{option.glyph}</b>{option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
