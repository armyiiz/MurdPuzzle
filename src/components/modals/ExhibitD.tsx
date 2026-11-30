import Image from 'next/image';
import { CaseDialog } from './CaseDialog';

export function ExhibitD({ onClose }: { onClose: () => void }) {
  return (
    <CaseDialog title="Exhibit D: แผนผังประกอบคดี" closeLabel="ปิดเอกสาร Exhibit D" onClose={onClose} wide>
      <p>ใช้แผนผังนี้เพื่อระบุตำแหน่งที่ตั้งและทิศทางของสถานที่ในคดี</p>
      <div className="mp-dialog-image">
        <Image src="/Exhibit D.webp" alt="แผนผังตำแหน่งและทิศทางของหลักฐานใน Exhibit D" fill unoptimized />
      </div>
    </CaseDialog>
  );
}
