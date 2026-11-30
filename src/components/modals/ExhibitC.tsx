import Image from 'next/image';
import { CaseDialog } from './CaseDialog';

export function ExhibitC({ onClose }: { onClose: () => void }) {
  return (
    <CaseDialog title="Exhibit C: วงกตบนซากปรักหักพังโบราณ" closeLabel="ปิดเอกสาร Exhibit C" onClose={onClose} wide>
      <p>แผนผังความสัมพันธ์เชิงตรรกะที่สลักไว้บนหินโบราณ</p>
      <div className="mp-dialog-image">
        <Image src="/Exhibit C.webp" alt="แผนผังวงกตและสัญลักษณ์บนซากปรักหักพัง" fill unoptimized />
      </div>
    </CaseDialog>
  );
}
