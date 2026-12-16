// 한 판의 진행 상태(이동 횟수, 되돌리기 기록). 불변 업데이트.
import { applyMove, isCleared } from './rules.js';

export function newGame(state) {
  return { state, moves: 0, history: [], cleared: isCleared(state) };
}

/** 새 state로 바꾸고 되돌리기 기록을 남긴다. 가지 추가와 섞기는 이동 횟수를 늘리지 않는다. */
export function apply(game, state, moveCount = 0) {
  return {
    state,
    moves: game.moves + moveCount,
    history: [...game.history, { state: game.state, moves: game.moves }],
    cleared: isCleared(state),
  };
}

/** 이동 시도. 불가능하면 game은 그대로, result는 null */
export function move(game, from, to, slot = 0) {
  const result = applyMove(game.state, from, to, slot);
  return { game: result ? apply(game, result.state, 1) : game, result };
}

export function canUndo(game) {
  return game.history.length > 0;
}

export function undo(game) {
  if (!canUndo(game)) return game;
  const prev = game.history.at(-1);
  return { state: prev.state, moves: prev.moves, history: game.history.slice(0, -1), cleared: false };
}

/** 처음 상태로 되돌리기 */
export function restart(game) {
  return newGame(game.history[0]?.state ?? game.state);
}
