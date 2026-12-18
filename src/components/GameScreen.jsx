import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { BADGE_NAMES, badgeOf, collect } from '../game/codex.js';
import { apply, canUndo, move, newGame, restart, undo } from '../game/game.js';
import { MAX_STAGE, generateStage, stageConfig, stageGoals } from '../game/generator.js';
import { BASKET, CAPACITY, addBranch, canMove, isDone } from '../game/rules.js';
import { hint as findHint, isDeadEnd, shuffleSolvable } from '../game/solver.js';
import { loadBoard, recordClear, saveBoard } from '../game/storage.js';
import { Basket } from './Basket.jsx';
import { Bird, preloadArt } from './Bird.jsx';
import { Branch } from './Branch.jsx';
import { Flyers, HOME_MS, MOVE_MS } from './Flyers.jsx';
import { Icon } from './Icon.jsx';
import { Nest } from './Nest.jsx';
import { SPECIES } from './species.js';

const HINTS = 3;
const UNDO_LIMIT = 5; // 설정에서 제한을 켰을 때
const STEP_MS = 70; // 여러 마리가 차례로 출발하는 간격
const REST_MS = 350; // 완성된 새들이 노래하고 떠나기까지
const TRIP_MS = HOME_MS + 5 * STEP_MS; // 6마리가 모두 둥지에 닿을 때까지
const LIFT_PX = 14; // 선택된 새가 떠 있는 높이 (CSS lift와 맞춤)

const rectOf = (el) => {
  const { left: x, top: y, width, height } = el.getBoundingClientRect();
  return { x, y, width, height };
};
const keyOf = (place) => (place === BASKET ? 'basket' : place);

// saved: 이어서 할 판 (storage.js의 loadBoard 참고), 새 판이면 null
// 선택 상태: null | { from: 가지 인덱스 | BASKET, slot: 바구니 번호 }
export function GameScreen({ stage, saved, progress, updateProgress, onNext, onHome, onLevels, onCodex, onSettings }) {
  const [game, setGame] = useState(() => saved?.game ?? newGame(generateStage(stage), stageGoals(stage)));
  const [goals, setGoals] = useState(game.goals); // 화면에 보이는 둥지와 사라진 가지. 떠나는 연출 동안 game.goals보다 늦게 따라간다
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false); // 새가 날아가는 중
  const [flyers, setFlyers] = useState([]);
  const [hiddenSlots, setHiddenSlots] = useState({}); // { 가지 인덱스 | 'basket': Set(칸) }
  const [revealed, setRevealed] = useState(null); // { branch, slot }
  const [hintMove, setHintMove] = useState(null);
  const [hintsLeft, setHintsLeft] = useState(saved?.hintsLeft ?? HINTS);
  const [undosUsed, setUndosUsed] = useState(saved?.undosUsed ?? 0);
  const [stuck, setStuck] = useState(false); // 더는 풀 수 없는 판
  const [toast, setToast] = useState('');
  const [showClear, setShowClear] = useState(false);
  const [collected, setCollected] = useState(saved?.collected ?? []); // 이번 판에 모은 새 [{ type, isNew, badge }]

  const slotEls = useRef({});
  const flyerId = useRef(0);
  const timers = useRef(new Set());
  const toastTimer = useRef(0);
  const treeEl = useRef(null);
  // 둥지로 떠날 새들의 줄. waiting: 차례를 기다리는 묶음, flying: 한 묶음이 날아가는 중, moving: 사람이 옮기는 새가 나는 중
  const homing = useRef({ waiting: [], flying: false, moving: false, cleared: false, run: 0 });
  const tops = useRef({}); // 가지들의 직전 높이

  const later = (fn, ms) => {
    const id = setTimeout(() => { timers.current.delete(id); fn(); }, ms);
    timers.current.add(id);
  };
  const flash = (message, ms = 2200) => {
    clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = setTimeout(() => setToast(''), ms);
  };

  useEffect(() => {
    preloadArt(stageConfig(stage).types);
    if (stage === 1) flash('알은 옆 새가 떠나면 깨어나요. 맨 위 둥지의 새를 모으면 가지가 사라져요.', 5000);
    const pending = timers.current;
    return () => {
      pending.forEach(clearTimeout);
      clearTimeout(toastTimer.current);
    };
  }, [stage]);

  // 하던 판을 저장해 두어, 처음 화면으로 나가거나 앱이 꺼져도 이어서 할 수 있다
  useEffect(() => {
    // 구경만 하고 나간 레벨이 다른 레벨의 하던 판을 덮어쓰지 않게 한다
    if (!canUndo(game) && loadBoard()?.stage !== stage) return;
    saveBoard(game.cleared ? null : { stage, game, collected, hintsLeft, undosUsed });
  }, [stage, game, collected, hintsLeft, undosUsed]);

  // 새가 앉은 뒤 잠깐 기다렸다가 막힌 판인지 살핀다 (탐색이 연출을 끊지 않도록)
  useEffect(() => {
    setStuck(false);
    if (game.cleared) return undefined;
    const id = setTimeout(() => setStuck(isDeadEnd(game.state)), 350);
    return () => clearTimeout(id);
  }, [game]);

  // 가지가 사라지거나 돌아오면 남은 가지들이 새 자리로 미끄러진다
  useLayoutEffect(() => {
    const before = tops.current;
    tops.current = {};
    for (const el of treeEl.current.querySelectorAll('.branch')) {
      const top = el.offsetTop;
      const old = before[el.dataset.branch];
      tops.current[el.dataset.branch] = top;
      if (old !== undefined && old !== top) {
        el.animate([{ transform: `translateY(${old - top}px)` }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
      }
    }
  }, [goals.gone, game.state.branches.length]);

  const slotRef = useCallback((place, slot, el) => {
    slotEls.current[`${place}-${slot}`] = el;
  }, []);
  const slotRect = (place, slot) => rectOf(slotEls.current[`${keyOf(place)}-${slot}`]);

  const deselect = () => {
    setSelected(null);
    setHintMove(null);
  };
  // 날아가는 새를 띄우고, 치우는 함수를 돌려준다
  const addFlyers = (list) => {
    const added = list.map((f) => ({ ...f, id: ++flyerId.current }));
    setFlyers((cur) => [...cur, ...added]);
    return () => setFlyers((cur) => cur.filter((f) => !added.includes(f)));
  };

  // 판을 예전 상태로 바꿀 때: 떠나던 새와 깨지던 알을 치우고 화면을 바로 맞춘다
  const reset = (next) => {
    homing.current = { waiting: [], flying: false, moving: false, cleared: false, run: homing.current.run + 1 };
    setGame(next);
    setGoals(next.goals);
    setFlyers([]);
    setRevealed(null);
    deselect();
  };

  // 도감 기록. 되돌리기로 같은 종류를 다시 완성해도 한 판에 한 번만 센다
  const collectBird = (type) => {
    if (collected.some((c) => c.type === type)) return;
    const { id } = SPECIES[type];
    const count = (progress.codex[id] ?? 0) + 1;
    const badge = badgeOf(count) !== badgeOf(count - 1) ? badgeOf(count) : null;
    setCollected([...collected, { type, isNew: count === 1, badge }]);
    updateProgress((p) => collect(p, id));
  };

  // 줄에서 한 묶음을 둥지로 보낸다: 가지가 사라지고, 새들이 닿으면 둥지에 다음 목표가 나온 뒤 다음 묶음이 떠난다.
  // 그동안에도 다른 새를 옮길 수 있다. 가지가 당겨지면 내려앉을 자리가 바뀌므로, 옮기는 새가 앉은 뒤에 떠난다.
  const sendHome = () => {
    const line = homing.current;
    if (line.flying || line.moving) return;
    const trip = line.waiting.shift();
    if (!trip) {
      if (line.cleared) setShowClear(true);
      return;
    }
    line.flying = true;
    const ifSame = (fn) => () => { if (homing.current.run === line.run) fn(); }; // 되돌리기로 치운 뒤에는 무시한다
    const { branch, slot, type, next } = trip;
    const to = slotRect('nest', slot);
    const size = slotRect(branch, 0).width;
    const at = { x: to.x + (to.width - size) / 2, y: to.y + (to.height - size) / 2 };
    const land = addFlyers(Array.from({ length: CAPACITY }, (_, k) => (
      { type, kind: 'home', from: slotRect(branch, CAPACITY - 1 - k), to: at, delay: k * STEP_MS })));
    setGoals((g) => ({ ...g, gone: [...g.gone, branch] }));
    later(ifSame(() => {
      land();
      setGoals((g) => ({ ...g, slots: g.slots.map((t, k) => (k === slot ? next : t)), queue: g.queue.slice(1) }));
      later(ifSame(() => {
        line.flying = false;
        sendHome();
      }), line.waiting.length ? 200 : 0);
    }), TRIP_MS);
  };

  const doMove = (from, to, slot = 0) => {
    const { branches } = game.state;
    const { game: nextGame, result, trips } = move(game, from, to, slot);
    if (!result) return;

    // 기록은 바로 남긴다. 날아가는 동안 화면을 나가도 잃지 않는다
    if (result.cleared !== null) collectBird(result.type);
    if (nextGame.cleared) updateProgress((p) => recordClear(p, stage));

    // 미끄러지던 가지가 있으면 제자리에 세우고 위치를 잰다
    for (const el of treeEl.current.children) el.getAnimations().forEach((a) => a.finish());
    homing.current.moving = true;

    // 1) 출발/도착 위치를 현재 화면에서 읽어 새를 날린다
    const srcSlot = (k) => (from === BASKET ? slot : branches[from].length - 1 - k);
    const dstSlot = (k) => (to === BASKET ? slot : branches[to].length + k);
    const order = Array.from({ length: result.moved }, (_, k) => k);
    const land = addFlyers(order.map((k) => {
      const src = slotRect(from, srcSlot(k));
      return { type: result.type, kind: 'move', from: { ...src, y: src.y - LIFT_PX }, to: slotRect(to, dstSlot(k)), delay: k * STEP_MS };
    }));
    deselect();
    setBusy(true);
    setHiddenSlots({ [keyOf(from)]: new Set(order.map(srcSlot)) });

    // 2) 도착하면 상태를 반영하고, 둥지의 목표를 모았으면 떠날 줄에 세운다
    later(() => {
      land();
      setGame(nextGame);
      setHiddenSlots({});
      if (result.revealed !== null) {
        setRevealed({ branch: from, slot: result.revealed });
        later(() => setRevealed(null), 700);
      }
      setBusy(false);
      homing.current.moving = false;
      homing.current.cleared = nextGame.cleared;
      homing.current.waiting.push(...trips);
      later(sendHome, trips.length ? REST_MS : 0);
    }, MOVE_MS + (result.moved - 1) * STEP_MS);
  };

  const { state } = game;
  const locked = busy || game.cleared;
  const fromBranch = selected !== null && selected.from !== BASKET;

  const onSelectBranch = (i) => {
    if (locked) return;
    if (selected !== null && canMove(state, selected.from, i, selected.slot)) {
      doMove(selected.from, i, selected.slot);
      return;
    }
    // 옮길 수 없는 곳을 누르면 선택을 풀고, 다른 가지면 그 가지의 새를 대신 고른다
    const pick = selected?.from !== i && state.branches[i].length > 0 && !isDone(state.branches[i]);
    deselect();
    if (pick) setSelected({ from: i, slot: 0 });
  };

  const onTapBasket = (k) => {
    if (locked) return;
    // 새가 든 바구니를 눌러도 다른 바구니가 비었으면 거기에 넣는다
    const empty = state.basket[k] === null ? k : state.basket.indexOf(null);
    if (fromBranch && empty >= 0) {
      doMove(selected.from, BASKET, empty);
      return;
    }
    const pick = !(selected?.from === BASKET && selected.slot === k) && state.basket[k] !== null;
    deselect();
    if (pick) setSelected({ from: BASKET, slot: k });
  };

  const undosLeft = Math.max(UNDO_LIMIT - undosUsed, 0);
  const onUndo = () => {
    if (progress.undoLimit) setUndosUsed(undosUsed + 1);
    reset(undo(game));
  };
  const onShuffle = () => {
    const next = shuffleSolvable(state);
    if (!next) return flash('지금은 섞을 수 있는 새가 없어요');
    setGame(apply(game, next));
    setRevealed(null);
    deselect();
  };
  const onAddBranch = () => {
    setGame(apply(game, addBranch(state)));
    deselect();
    // 화면 밖에 놓였으면 보이는 곳까지 내린다
    later(() => treeEl.current.scrollTo({ top: treeEl.current.scrollHeight, behavior: 'smooth' }), 50);
  };
  const canRestart = canUndo(game) || hintsLeft < HINTS; // 새를 옮기기 전에 힌트만 썼어도 다시 시작할 수 있다
  const onRestart = () => {
    reset(canUndo(game) ? restart(game) : game);
    setHintsLeft(HINTS);
  };
  const onHint = () => {
    if (hintsLeft <= 0) return flash('이번 레벨의 힌트를 다 썼어요');
    const found = findHint(state);
    if (!found) return flash('여기서는 길이 안 보여요. 가지를 추가하거나 섞어 보세요');
    setHintsLeft(hintsLeft - 1);
    // 옮길 새를 대신 골라 주고, 갈 곳을 빛나게 한다. 빛나는 곳만 누르면 된다
    setSelected({ from: found[0], slot: found[0] === BASKET ? found[2] : 0 });
    setHintMove(found);
  };

  const hinted = (to, slot) => hintMove !== null && hintMove[1] === to && (to !== BASKET || hintMove[2] === slot);
  const canDrop = (to, slot) => selected !== null && !locked && canMove(state, selected.from, to, slot);

  // 짝수 번째는 왼쪽, 홀수 번째는 오른쪽 열. 사라진 가지를 빼고 열마다 위로 당긴다
  const rows = [0, 0];
  const shown = [];
  state.branches.forEach((birds, i) => { if (!goals.gone.includes(i)) shown.push({ birds, i, row: ++rows[i % 2] }); });
  // 새 크기는 처음 판에 맞춘다. 가지가 사라져도 커지지 않아 손에 익은 자리가 유지된다
  const sizeRows = Math.max(...rows, Math.ceil(game.initial.branches.length / 2));
  const waiting = goals.queue.length;

  return (
    <div className="screen" style={{ '--rows': sizeRows }}>
      <header className="hud">
        <button className="round" onClick={onHome} aria-label="처음 화면"><Icon name="home" /></button>
        <h1 className="pill">레벨 {stage}</h1>
        <span className="spacer" />
        <button className="round" onClick={onRestart} disabled={locked || !canRestart} aria-label="다시 시작"><Icon name="restart" /></button>
        <button className="round" onClick={onCodex} aria-label="새 도감"><Icon name="book" /></button>
        <button className="round" onClick={onSettings} aria-label="설정"><Icon name="gear" /></button>
      </header>

      <div className="nests">
        <small>모을 새</small>
        {goals.slots.map((type, k) => <Nest key={k} index={k} type={type} slotRef={slotRef} />)}
        <small>{waiting > 0 && `다음 ${waiting}`}</small>
      </div>

      <main className="tree" ref={treeEl} onClick={(e) => { if (e.target === e.currentTarget) deselect(); }}>
        {shown.map(({ birds, i, row }) => (
          <Branch
            key={i}
            index={i}
            row={row}
            birds={birds}
            veil={state.veil[i]}
            selected={selected?.from === i}
            target={canDrop(i, selected?.slot)}
            hinted={hinted(i)}
            hiddenSlots={hiddenSlots[i]}
            revealed={revealed?.branch === i ? revealed.slot : null}
            onSelect={onSelectBranch}
            slotRef={slotRef}
          />
        ))}
      </main>

      <div className="baskets">
        {state.basket.map((type, k) => (
          <Basket
            key={k}
            index={k}
            type={type}
            selected={selected?.from === BASKET && selected.slot === k}
            target={fromBranch && canDrop(BASKET, k)}
            hinted={hinted(BASKET, k)}
            hidden={hiddenSlots.basket?.has(k)}
            onTap={onTapBasket}
            slotRef={slotRef}
          />
        ))}
      </div>

      <footer className="dock">
        <button className="action" onClick={onUndo} disabled={locked || !canUndo(game) || (progress.undoLimit && undosLeft === 0)}>
          <Icon name="undo" />되돌리기{progress.undoLimit && <span className="badge">{undosLeft}</span>}
        </button>
        <button className="action" onClick={onShuffle} disabled={locked}><Icon name="shuffle" />섞기</button>
        <button className={`action primary ${stuck ? 'nudge' : ''}`} onClick={onAddBranch} disabled={locked}><Icon name="branch" />가지 추가</button>
        <button className="action" onClick={onHint} disabled={locked}><Icon name="hint" />힌트<span className="badge">{hintsLeft}</span></button>
      </footer>

      {(toast || stuck) && <div className="toast" role="status">{toast || '이대로는 풀 수 없어요. 가지를 추가해 볼까요?'}</div>}
      {showClear && <ClearCard stage={stage} moves={game.moves} collected={collected} onNext={onNext} onLevels={onLevels} />}
      <Flyers flyers={flyers} />
    </div>
  );
}

function ClearCard({ stage, moves, collected, onNext, onLevels }) {
  const last = stage >= MAX_STAGE;
  const note = ({ isNew, badge }) => (badge ? `${BADGE_NAMES[badge]}배지!` : isNew ? '새로 등록!' : '+1');
  return (
    <div className="overlay center" role="dialog" aria-label="레벨 클리어">
      <div className="card">
        <h2>레벨 {stage} 클리어!</h2>
        <p>{last ? '마지막 레벨까지 모두 깼어요.' : `${moves}번 만에 모두 둥지로 돌아갔어요.`}</p>
        <ul className="gathered">
          {collected.map((c) => (
            <li key={c.type} className={c.isNew ? 'new' : ''}><Bird type={c.type} art="done" /><b>{note(c)}</b></li>
          ))}
        </ul>
        {!last && <button className="big" onClick={onNext}>다음 레벨</button>}
        <button className={last ? 'big' : 'link'} onClick={onLevels}>레벨 고르기</button>
      </div>
    </div>
  );
}
