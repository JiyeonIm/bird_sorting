import { MAX_STAGE } from '../game/generator.js';
import { Icon } from './Icon.jsx';

export function Levels({ highestStage, onPlay, onHome }) {
  return (
    <div className="screen">
      <header className="hud">
        <button className="round" onClick={onHome} aria-label="처음 화면"><Icon name="home" /></button>
        <h1 className="pill">레벨 고르기</h1>
      </header>
      <div className="levels">
        {Array.from({ length: MAX_STAGE }, (_, i) => i + 1).map((n) => (
          <button key={n} disabled={n > highestStage} onClick={() => onPlay(n)} aria-label={`레벨 ${n}`}
            className={n < highestStage ? 'cleared' : n === highestStage ? 'current' : ''}>{n}</button>
        ))}
      </div>
    </div>
  );
}
