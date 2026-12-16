import { MAX_STAGE } from '../game/generator.js';
import { loadBoard } from '../game/storage.js';
import { Bird } from './Bird.jsx';
import { Logo } from './Logo.jsx';
import { SPECIES } from './species.js';

export function Title({ progress, onPlay, onLevels, onCodex, onSettings }) {
  const saved = loadBoard();
  const resume = saved?.game.history.length > 0;
  const stage = resume ? saved.stage : Math.min(progress.highestStage, MAX_STAGE);
  return (
    <div className="screen title">
      <div className="flock" aria-hidden="true">
        {[8, 0, 11, 4, 2].map((t) => <span className="slot" key={t}><Bird type={t} label="" /></span>)}
      </div>
      <Logo />
      <p>같은 새끼리 한 가지에 모아 주세요</p>
      <button className="big" onClick={() => onPlay(stage)}>레벨 {stage} {resume ? '이어하기' : '시작'}</button>
      <button className="plain" onClick={onLevels}>레벨 고르기</button>
      <button className="plain" onClick={onCodex}>새 도감 {Object.keys(progress.codex).length}/{SPECIES.length}</button>
      <button className="link" onClick={onSettings}>설정</button>
    </div>
  );
}
