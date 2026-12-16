// 한 판의 진행 상태(처음 상태, 모을 새, 이동 횟수, 되돌리기 기록). 불변 업데이트.
import { fillNests, newGoals } from './goals.js';
import { applyMove, isCleared } from './rules.js';

/** order: 둥지에 나오는 순서대로 모을 새의 종류 (묶음마다 하나) */
export function newGame(state, order = []) {
  const goals = newGoals(order);
  return { initial: state, firstGoals: goals, state, goals, moves: 0, history: [], cleared: isCleared(state) };
}

/** 새 state로 바꾸고 되돌리기 기록을 남긴다. 가지 추가와 섞기는 이동 횟수를 늘리지 않는다. */
export function apply(game, state, moves = game.moves, goals = game.goals) {
  return {
    ...game,
    state,
    goals,
    moves,
    history: [...game.history, { state: game.state, goals: game.goals, moves: game.moves }],
    cleared: isCleared(state),
  };
}

/** 이동 시도. 불가능하면 game은 그대로, result는 null. trips: 이 이동으로 둥지로 떠나는 새들 (goals.js 참고) */
export function move(game, from, to, slot = 0) {
  const result = applyMove(game.state, from, to, slot);
  if (!result) return { game, result, trips: [] };
  const { goals, trips } = fillNests(game.goals, result.state);
  return { game: apply(game, result.state, game.moves + 1, goals), result, trips };
}

export function canUndo(game) {
  return game.history.length > 0;
}

export function undo(game) {
  if (!canUndo(game)) return game;
  const { state, goals, moves } = game.history.at(-1);
  return { ...game, state, goals, moves, history: game.history.slice(0, -1), cleared: false };
}

/** 처음 상태로. 실수로 눌러도 되돌릴 수 있게 기록을 남긴다 */
export function restart(game) {
  return apply(game, game.initial, 0, game.firstGoals);
}
