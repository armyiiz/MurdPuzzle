import { useState } from 'react';

const practiceSteps = [
  {
    evidence: 'ในคดีฝึก ขวัญอยู่ในห้องสมุด',
    pair: 'ขวัญ กับ ห้องสมุด',
    answer: 'yes',
    correction: 'เบาะแสจับคู่ขวัญกับห้องสมุดโดยตรง ลองเลือก ✓ ยืนยัน',
  },
  {
    evidence: 'แต่ละคนอยู่คนละห้อง และขวัญอยู่ในห้องสมุดแล้ว',
    pair: 'มิน กับ ห้องสมุด',
    answer: 'no',
    correction: 'ห้องสมุดมีขวัญอยู่แล้ว มินจึงอยู่ที่ห้องนี้ไม่ได้ ลองเลือก × ตัดออก',
  },
] as const;

export function HowToPlay({ onStart }: { onStart: () => void }) {
  const [stepIndex, setStepIndex] = useState(0);
  const [incorrect, setIncorrect] = useState(false);
  const step = practiceSteps[stepIndex];

  function choose(answer: 'yes' | 'no') {
    if (!step) return;
    setIncorrect(answer !== step.answer);
    if (answer === step.answer) setStepIndex(stepIndex + 1);
  }

  return (
    <div className="mp-help-screen">
      <h1>วิธีเล่น</h1>
      <p>อ่านเบาะแสแล้วจับคู่คน อาวุธ และสถานที่ คดีระดับสูงเพิ่มแรงจูงใจหรือคำให้การให้ตรวจด้วย</p>
      <section className="mp-panel" aria-labelledby="mp-practice-title">
        <h2 id="mp-practice-title">ลองลงเครื่องหมาย</h2>
        <div aria-live="polite">
          {step ? (
            <>
              <p>{step.evidence}</p>
              <div className="mp-practice" role="group" aria-label={'เลือกเครื่องหมายให้ ' + step.pair}>
                <span>{step.pair}</span>
                <button type="button" className="mp-button mp-button-quiet" onClick={() => choose('no')}>× ตัดออก</button>
                <button type="button" className="mp-button mp-button-quiet" onClick={() => choose('yes')}>✓ ยืนยัน</button>
              </div>
              {incorrect && <p className="mp-practice-status">{step.correction}</p>}
            </>
          ) : (
            <p className="mp-practice-status">ทำได้แล้วค่ะ ลองใช้วิธีนี้กับแฟ้มคดีจริงได้เลย</p>
          )}
        </div>
      </section>
      <section className="mp-panel">
        <h2>ใช้สมุดนักสืบ</h2>
        <p>เลือก × เพื่อตัดออก ✓ เพื่อยืนยัน หรือ ? เพื่อจำว่ายังสงสัย แล้วแตะช่องในตาราง เมื่อยืนยันคู่หนึ่ง สมุดจะช่วยตัดช่องว่างอื่นในแถวและคอลัมน์ของคู่นั้นให้</p>
        <p>แตะหัวแถวหรือหัวคอลัมน์เพื่อดูชื่อเต็ม หากตารางแน่นให้กดขยาย แล้วย้อนการลงเครื่องหมายล่าสุดได้จากปุ่มด้านบน</p>
      </section>
      <section className="mp-panel">
        <h2>เมื่อเบาะแสอ่านยาก</h2>
        <p>เปิดแฟ้มดูข้อมูลอย่างน้ำหนักอาวุธหรือว่าห้องไหนอยู่กลางแจ้ง ในคดีที่มีคำให้การ ผู้ต้องสงสัยที่โกหกคือคนร้าย ส่วนรหัสลับเปิดถอดได้จากเมนูเครื่องมือในสมุด</p>
      </section>
      <button className="mp-button mp-button-primary" type="button" onClick={onStart}>ไปที่คดี <i className="fa-solid fa-arrow-right" aria-hidden="true" /></button>
    </div>
  );
}
