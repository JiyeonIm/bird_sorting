// 한 판의 진행 상태(이동 횟수, 되돌리기 기록). 불변 업데이트.
import { applyMove, isCleared } from './rules.js';

export function newGame(state) {
  return { state, moves: 0, history: [], cleared: isCleared(state) };
}

/** 이동 시도. 불가능하면 game은 그대로, result는 null */
export function move(game, from, to, slot = 0) {
  const result = applyMove(game.state, from, to, slot);
  if (!result) return { game, result: null };
  return {
    game: {
      state: result.state,
      moves: game.moves + 1,
      history: [...game.history, { state: game.state, moves: game.moves }],
      cleared: isCleared(result.state),
    },
    result,
  };
}

export function canUndo(game) {
  return game.history.length > 0;
}

export function undo(game) {
  if (!canUndo(game)) return game;
  const prev = game.history[game.history.length - 1];
  return {
    state: prev.state,
    moves: prev.moves,
    history: game.history.slice(0, -1),
    cleared: false,
  };
}

/** 처음 상태로 되돌리기 */
export function restart(game) {
  const first = game.history.length > 0 ? game.history[0].state : game.state;
  return newGame(first);
}
