import { useEffect, useState } from 'react';
import { Codex } from './components/Codex.jsx';
import { GameScreen } from './components/GameScreen.jsx';
import { Levels } from './components/Levels.jsx';
import { Settings } from './components/Settings.jsx';
import { Title } from './components/Title.jsx';
import { DEFAULT_SAVE, loadProgress, saveProgress } from './game/storage.js';

// 개발 중에는 ?stage=번호 로 원하는 레벨을 바로 열 수 있다
const devStage = import.meta.env.DEV ? Number(new URLSearchParams(location.search).get('stage')) : 0;

export default function App() {
  const [progress, setProgress] = useState(() => loadProgress());
  const [screen, setScreen] = useState(devStage ? 'game' : 'title'); // title | levels | game
  const [play, setPlay] = useState({ id: 0, stage: devStage || 1 }); // id가 바뀌면 새 판
  const [sheet, setSheet] = useState(null); // null | codex | settings (화면 위에 겹친다)

  useEffect(() => { saveProgress(progress); }, [progress]);

  const startStage = (stage) => {
    setPlay((p) => ({ id: p.id + 1, stage }));
    setScreen('game');
  };
  const goTo = {
    onHome: () => setScreen('title'),
    onLevels: () => setScreen('levels'),
    onCodex: () => setSheet('codex'),
    onSettings: () => setSheet('settings'),
  };
  const reset = () => {
    setProgress(DEFAULT_SAVE);
    setSheet(null);
    setScreen('title');
  };

  return (
    <div className="game">
      <div className="bg" aria-hidden="true">
        <div className="cloud c1" /><div className="cloud c2" />
        <div className="hill h1" /><div className="hill h2" /><div className="hill h3" />
      </div>
      {screen === 'title' && <Title progress={progress} onPlay={startStage} {...goTo} />}
      {screen === 'levels' && <Levels highestStage={progress.highestStage} onPlay={startStage} onHome={goTo.onHome} />}
      {screen === 'game' && (
        <GameScreen key={play.id} stage={play.stage} progress={progress} updateProgress={setProgress}
          onNext={() => startStage(play.stage + 1)} {...goTo} />
      )}
      {sheet === 'codex' && <Codex codex={progress.codex} onClose={() => setSheet(null)} />}
      {sheet === 'settings' && (
        <Settings undoLimit={progress.undoLimit} onUndoLimit={(undoLimit) => setProgress((p) => ({ ...p, undoLimit }))}
          onReset={reset} onClose={() => setSheet(null)} />
      )}
    </div>
  );
}
