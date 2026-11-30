import anagramDict from '../../data/anagramDictionary.json';
import { CaseDialog } from './CaseDialog';

type DecrypterProps = {
  onClose: () => void;
  cipherInput: string;
  setCipherInput: (input: string) => void;
};

function substitute(value: string, transform: (index: number) => number) {
  return value.replace(/[a-zA-Z]/g, character => {
    const base = character >= 'a' ? 97 : 65;
    return String.fromCharCode(base + transform(character.charCodeAt(0) - base));
  });
}

const dictionary: Record<string, string> = anagramDict;

export function Decrypter({ onClose, cipherInput, setCipherInput }: DecrypterProps) {
  function close() {
    setCipherInput('');
    onClose();
  }

  const words = cipherInput.trim().split(/\s+/).map(raw => {
    const letters = raw.replace(/[^a-zA-Z]/g, '');
    const sorted = letters.toLowerCase().split('').sort().join('');
    return { text: (dictionary[sorted] ?? sorted) || raw, match: Boolean(dictionary[sorted]) };
  });

  return (
    <CaseDialog title="เครื่องมือถอดรหัส" closeLabel="ปิดเครื่องมือถอดรหัส" onClose={close}>
      <label htmlFor="mp-cipher-input">ใส่รหัสลับ</label>
      <textarea id="mp-cipher-input" rows={3} placeholder="เช่น ZTVMG…" value={cipherInput} onChange={event => setCipherInput(event.target.value)} />
      <section className="mp-panel">
        <h3>ขยับอักษร +1</h3>
        <p className="mp-decoder-output">{substitute(cipherInput, index => (index + 1) % 26) || '—'}</p>
      </section>
      <section className="mp-panel">
        <h3>Atbash · A สลับกับ Z</h3>
        <p className="mp-decoder-output">{substitute(cipherInput, index => 25 - index) || '—'}</p>
      </section>
      <section className="mp-panel">
        <h3>สลับตัวอักษรหาคำศัพท์</h3>
        <p className="mp-decoder-output">
          {cipherInput.trim() ? words.map((word, index) => word.match ? <strong key={index}>{word.text} </strong> : <span key={index}>{word.text} </span>) : '—'}
        </p>
        <small>คำตัวหนาคือคำที่พบในพจนานุกรม คำอื่นแสดงตัวอักษรที่เรียงแล้ว</small>
      </section>
    </CaseDialog>
  );
}
