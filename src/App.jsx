import { useCallback, useEffect, useRef, useState } from 'react';
import { SpriteDefs, Icon, Bird } from './components/Bird.jsx';
import { Basket } from './components/Basket.jsx';
import { Branch } from './components/Branch.jsx';
import { Flyers } from './components/Flyers.jsx';
import { SPECIES } from './components/species.js';
import { BASKET, basketLockedNow, canMove, isLocked, lockRemaining } from './game/rules.js';
import { canUndo, move, newGame, restart, undo } from './game/game.js';
import { BASKET_LOCK_STAGE, LOCK_STAGE, MAX_STAGE, VEIL_STAGE, generateStage } from './game/generator.js';
import { hint as findHint } from './game/solver.js';
import { loadProgress, recordClear, saveProgress } from './game/storage.js';

const HINTS_PER_STAGE = 3;
const MOVE_MS = 480;
const AWAY_MS = 1100;
const LIFT_PX = 18; // 선택된 새가 떠 있는 높이 (CSS .selected와 맞춤)

// 새 규칙이 처음 등장하는 스테이지의 안내 문구
const RULE_NOTES = {
  [VEIL_STAGE]: '가려진 새(?)가 나타났어요. 바깥쪽 새가 빠져나가면 정체가 드러나요.',
  [LOCK_STAGE]: '자물쇠가 걸린 가지는 숫자만큼 새 종류를 날려 보내면 열려요.',
  [BASKET_LOCK_STAGE]: '바구니 한 칸이 잠겼어요. 새 1종을 모으면 열려요.',
};

// 개발 중에는 ?stage=번호 로 원하는 스테이지를 바로 열 수 있다
const devStage = () => {
  if (!import.meta.env.DEV) return null;
  const n = Number(new URLSearchParams(globalThis.location?.search).get('stage'));
  return Number.isInteger(n) && n >= 1 ? n : null;
};

const sideOf = (i) => (i % 2 === 0 ? 'L' : 'R');
const slotKey = (from, slot) => `${from === BASKET ? 'basket' : from}-${slot}`;
const rectOf = (el) => {
  const r = el.getBoundingClientRect();
  return { x: r.left, y: r.top, width: r.width, height: r.height };
};

// 선택 상태: null | { from: 가지 인덱스 | BASKET, slot }  (slot은 바구니에서 고른 칸)
export default function App() {
  const [progress, setProgress] = useState(loadProgress);
  const [stage, setStage] = useState(() => devStage() ?? Math.min(progress.stage, MAX_STAGE));
  const [game, setGame] = useState(() => newGame(generateStage(stage)));
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [flyers, setFlyers] = useState([]);
  const [hiddenSlots, setHiddenSlots] = useState({}); // { 가지 인덱스 | 'basket': Set(slot) }
  const [hintMove, setHintMove] = useState(null);
  const [hintsLeft, setHintsLeft] = useState(HINTS_PER_STAGE);
  const [shakeKey, setShakeKey] = useState(null); // 가지 인덱스 | 'basket'
  const [toast, setToast] = useState('');
  const [showClear, setShowClear] = useState(false);
  const [ruleNote, setRuleNote] = useState('');

  const slotEls = useRef({});
  const flyerId = useRef(0);
  const timers = useRef([]);

  const later = useCallback((fn, ms) => {
    timers.current.push(setTimeout(fn, ms));
  }, []);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // 새 규칙이 처음 나오는 스테이지에 처음 도착했을 때만 안내한다
  useEffect(() => {
    const note = RULE_NOTES[stage];
    if (!note || stage < progress.highestStage) return undefined;
    setRuleNote(note);
    const id = setTimeout(() => setRuleNote(''), 4500);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  const slotRef = useCallback((branch, slot, el) => {
    if (el) slotEls.current[`${branch}-${slot}`] = el;
    else delete slotEls.current[`${branch}-${slot}`];
  }, []);

  const flash = (message) => {
    setToast(message);
    later(() => setToast(''), 1800);
  };

  const shakeOf = (key) => {
    setShakeKey(key);
    later(() => setShakeKey(null), 400);
  };

  const startStage = (n) => {
    setStage(n);
    setGame(newGame(generateStage(n)));
    setSelected(null);
    setBusy(false);
    setFlyers([]);
    setHiddenSlots({});
    setHintMove(null);
    setHintsLeft(HINTS_PER_STAGE);
    setShowClear(false);
    setRuleNote('');
  };

  // 날아가는 연출은 게임 상태와 별개로 여러 개가 동시에 존재할 수 있다
  const addFlyers = (list) => setFlyers((cur) => [...cur, ...list]);
  const dropFlyers = (ids) => setFlyers((cur) => cur.filter((f) => !ids.includes(f.id)));

  const finishStage = (finished, delay) => {
    const next = recordClear(progress, stage);
    setProgress(next);
    saveProgress(next);
    later(() => setShowClear(true), delay);
  };

  // from/to: 가지 인덱스 또는 BASKET. slot: 바구니에서 꺼낼 칸
  const doMove = (from, to, slot = 0) => {
    const { branches, basket } = game.state;
    const { game: nextGame, result } = move(game, from, to, slot);
    if (!result) return;

    // 1) 날아갈 새들의 출발/도착 위치를 현재 화면에서 읽는다
    const srcLen = from === BASKET ? 0 : branches[from].length;
    const dstLen = to === BASKET ? basket.length : branches[to].length;
    const move_flyers = [];
    const hide = new Set();
    for (let k = 0; k < result.moved; k++) {
      const srcSlot = from === BASKET ? slot : srcLen - 1 - k;
      const src = rectOf(slotEls.current[slotKey(from, srcSlot)]);
      const dst = rectOf(slotEls.current[slotKey(to, dstLen + k)]);
      hide.add(srcSlot);
      move_flyers.push({
        id: ++flyerId.current, type: result.type, kind: 'move',
        from: { ...src, y: src.y - LIFT_PX }, to: dst, delay: k * 70,
      });
    }
    setSelected(null);
    setBusy(true);
    setHiddenSlots({ [from === BASKET ? 'basket' : from]: hide });
    addFlyers(move_flyers);
    const moveIds = move_flyers.map((f) => f.id);

    // 2) 도착하면 실제 상태 반영. 한 종류가 가득 모였으면 함께 날아가는데,
    //    그동안에도 다른 새는 계속 움직일 수 있다 (busy는 여기서 풀린다)
    const flightMs = MOVE_MS + (result.moved - 1) * 70;
    later(() => {
      setGame(nextGame);
      setHiddenSlots({});
      dropFlyers(moveIds);
      setBusy(false);
      if (result.cleared === null) {
        if (nextGame.cleared) finishStage(nextGame, 700);
        return;
      }
      const away = [];
      for (let k = 0; k < nextGame.state.capacity; k++) {
        const rect = rectOf(slotEls.current[`${result.cleared}-${k}`]);
        away.push({
          id: ++flyerId.current, type: result.type, kind: 'away',
          from: rect, to: rect, delay: k * 60, dir: k % 2 === 0 ? -1 : 1,
        });
      }
      addFlyers(away);
      const awayMs = AWAY_MS + away.length * 60;
      later(() => dropFlyers(away.map((f) => f.id)), awayMs);
      if (nextGame.cleared) finishStage(nextGame, awayMs);
    }, flightMs);
  };

  const locked = busy || game.cleared;

  const onSelectBranch = (i) => {
    if (locked) return;
    setHintMove(null);
    const { state } = game;
    if (isLocked(state, i)) {
      shakeOf(i);
      flash(`새 ${lockRemaining(state, i)}종을 더 모으면 열려요`);
      return;
    }
    if (selected === null) {
      if (state.branches[i].length > 0) setSelected({ from: i, slot: 0 });
      return;
    }
    if (selected.from === i) {
      setSelected(null);
      return;
    }
    if (!canMove(state, selected.from, i, selected.slot)) {
      shakeOf(i); // 잘못된 이동: 흔들림으로 알려 주고 선택은 유지
      return;
    }
    doMove(selected.from, i, selected.slot);
  };

  const onTapBasket = (k) => {
    if (locked) return;
    setHintMove(null);
    const { state } = game;
    if (selected === null) {
      if (state.basket[k] !== undefined) setSelected({ from: BASKET, slot: k });
      return;
    }
    if (selected.from === BASKET) {
      // 같은 새를 다시 누르면 해제, 다른 새를 누르면 그 새로 바꿈
      setSelected(selected.slot === k || state.basket[k] === undefined ? null : { from: BASKET, slot: k });
      return;
    }
    if (!canMove(state, selected.from, BASKET)) {
      shakeOf('basket'); // 바구니가 가득 참
      if (basketLockedNow(state) > 0 && state.basket.length >= state.basketCapacity - basketLockedNow(state)) {
        flash(`바구니 칸이 잠겨 있어요. 새 ${state.basketLockAt - state.done}종을 더 모으면 열려요`);
      }
      return;
    }
    doMove(selected.from, BASKET);
  };

  const onUndo = () => {
    if (busy || !canUndo(game)) return;
    setGame(undo(game));
    setSelected(null);
    setHintMove(null);
  };

  const onRestart = () => {
    if (busy) return;
    setGame(restart(game));
    setSelected(null);
    setHintMove(null);
  };

  const onHint = () => {
    if (busy || game.cleared) return;
    if (hintsLeft <= 0) return flash('힌트를 모두 사용했어요');
    const h = findHint(game.state);
    if (!h) return flash('막혔어요! 되돌리기를 써보세요');
    setHintsLeft((n) => n - 1);
    setSelected(null);
    setHintMove(h);
  };

  const { state } = game;
  const { branches, capacity } = state;
  const picked = selected !== null && !locked;
  const canDrop = (i) => picked && selected.from !== i && canMove(state, selected.from, i, selected.slot);
  const hintedBranch = (i) => hintMove !== null && (hintMove[0] === i || hintMove[1] === i);

  return (
    <div className="game" style={{ '--n': branches.length }}>
      <SpriteDefs />
      <div className="bg">
        <div className="cloud c1" /><div className="cloud c2" />
        <div className="hill h1" /><div className="hill h2" /><div className="hill h3" />
      </div>

      <header className="hud">
        <div className="pill">🌿 <b>Stage {stage}</b></div>
        <div className="pill"><small>이동</small><b>{game.moves}</b></div>
      </header>
      <p className="title">같은 새끼리 한 가지에 모아주세요</p>

      <main className="tree">
        {branches.map((birds, i) => (
          <Branch
            key={i}
            index={i}
            side={sideOf(i)}
            birds={birds}
            capacity={capacity}
            veil={state.veil[i]}
            lockLeft={lockRemaining(state, i)}
            selected={selected !== null && selected.from === i}
            target={canDrop(i)}
            hinted={hintedBranch(i)}
            shake={shakeKey === i}
            hiddenSlots={hiddenSlots[i]}
            onSelect={onSelectBranch}
            slotRef={slotRef}
          />
        ))}
      </main>

      <Basket
        birds={state.basket}
        capacity={state.basketCapacity}
        lockedSlots={basketLockedNow(state)}
        lockLeft={Math.max(0, state.basketLockAt - state.done)}
        selectedSlot={selected !== null && selected.from === BASKET ? selected.slot : null}
        target={picked && selected.from !== BASKET && canMove(state, selected.from, BASKET)}
        hinted={hintMove !== null && (hintMove[0] === BASKET || hintMove[1] === BASKET)}
        shake={shakeKey === 'basket'}
        hiddenSlots={hiddenSlots.basket}
        onTap={onTapBasket}
        slotRef={slotRef}
      />

      <footer className="dock">
        <button className="action" onClick={onUndo} disabled={busy || !canUndo(game)}>
          <Icon name="undo" />되돌리기
        </button>
        <button className="action primary" onClick={onHint} disabled={busy || game.cleared}>
          <Icon name="hint" />힌트<span className="badge">{hintsLeft}</span>
        </button>
        <button className="action" onClick={onRestart} disabled={busy || game.moves === 0}>
          <Icon name="restart" />다시하기
        </button>
      </footer>

      {ruleNote && (
        <button type="button" className="rule-note" onClick={() => setRuleNote('')}>
          <b>새 규칙!</b> {ruleNote}
        </button>
      )}
      {toast && <div className="toast">{toast}</div>}

      {showClear && (
        <div className="clear-overlay">
          <div className="parade" aria-hidden="true">
            {SPECIES.map((_, t) => <Bird key={t} type={t} style={{ '--i': t }} />)}
          </div>
          <div className="clear-card">
            <h2>스테이지 클리어!</h2>
            <p>{game.moves}번 만에 모두 날아갔어요</p>
            {stage >= MAX_STAGE ? (
              <>
                <p className="best">🎉 모든 스테이지를 클리어했어요!</p>
                <button className="next" onClick={() => startStage(1)}>처음부터 다시 →</button>
              </>
            ) : (
              <button className="next" onClick={() => startStage(stage + 1)}>다음 스테이지 →</button>
            )}
          </div>
        </div>
      )}

      <Flyers flyers={flyers} />
    </div>
  );
}
