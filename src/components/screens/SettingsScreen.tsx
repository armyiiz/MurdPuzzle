import { useState } from 'react';
import { caseCatalog } from '../../data/allCases';

export function SettingsScreen({ onSetProgress }: { onSetProgress: (ids: string[]) => boolean }) {
  const [status, setStatus] = useState('');

  function resetCompletion() {
    if (!window.confirm('รีเซ็ตสถานะปิดคดีและการปลดล็อกหรือไม่? ตาราง โน้ต และร่างคำตอบในแต่ละคดีจะยังอยู่')) return;
    setStatus(onSetProgress([]) ? 'รีเซ็ตสถานะปิดคดีแล้ว' : 'เครื่องนี้บันทึกการรีเซ็ตไม่สำเร็จ');
  }

  return (
    <div className="mp-settings">
      <h1>ตั้งค่า</h1>
      <section className="mp-panel">
        <h2>ข้อมูลการเล่น</h2>
        <p>ตาราง โน้ต คำให้การ และร่างคำตอบจะบันทึกในเบราว์เซอร์นี้โดยอัตโนมัติ</p>
        <button className="mp-button mp-button-quiet" type="button" onClick={resetCompletion}>รีเซ็ตสถานะปิดคดี</button>
        {status && <p role="status">{status}</p>}
      </section>
      {process.env.NODE_ENV === 'development' && (
        <section className="mp-panel">
          <h2>ทดสอบในเครื่อง</h2>
          <button className="mp-button mp-button-quiet" type="button" onClick={() => {
            setStatus(onSetProgress(caseCatalog.map(caseData => caseData.id)) ? 'เปิดคดีทั้งหมดสำหรับทดสอบแล้ว' : 'บันทึกสถานะทดสอบไม่สำเร็จ');
          }}>เปิดคดีทั้งหมดสำหรับทดสอบ</button>
        </section>
      )}
    </div>
  );
}
