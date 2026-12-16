import { useState } from 'react';

export function Settings({ undoLimit, onUndoLimit, onReset, onClose }) {
  const [asking, setAsking] = useState(false);
  return (
    <div className="overlay center" role="dialog" aria-label="설정">
      <div className="card">
        <h2>설정</h2>
        <label className="row">
          <span>되돌리기를 레벨당 5번으로 제한</span>
          <input type="checkbox" checked={undoLimit} onChange={(e) => onUndoLimit(e.target.checked)} />
        </label>
        {asking ? (
          <div className="ask">
            <p>열린 레벨과 도감 기록이 모두 지워지고 되돌릴 수 없어요.</p>
            <button className="plain danger" onClick={onReset}>모두 지우기</button>
            <button className="plain" onClick={() => setAsking(false)}>취소</button>
          </div>
        ) : <button className="plain" onClick={() => setAsking(true)}>진행 기록 지우기</button>}
        <button className="big" onClick={onClose}>닫기</button>
      </div>
    </div>
  );
}
