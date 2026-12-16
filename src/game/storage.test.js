import { describe, expect, it } from 'vitest';
import { newGame, move, undo } from './game.js';
import { generateStage, stageGoals } from './generator.js';
import { solve } from './solver.js';
import { DEFAULT_SAVE, loadBoard, loadProgress, recordClear, saveBoard, saveProgress } from './storage.js';
import { badgeOf, collect, nextGoal } from './codex.js';

const memory = (raw) => {
  let v = raw ?? null;
  return { getItem: () => v, setItem: (_, x) => { v = x; } };
};

describe('저장', () => {
  it('저장한 레벨, 도감, 설정을 그대로 불러온다', () => {
    const st = memory();
    const p = { highestStage: 6, codex: { owl: 3 }, undoLimit: true };
    expect(saveProgress(p, st)).toBe(true);
    expect(loadProgress(st)).toEqual(p);
  });
  it('예전 게임의 저장 데이터에서 도달 레벨을 이어받는다', () => {
    expect(loadProgress(memory('{"stage":3,"highestStage":9}'))).toEqual({ ...DEFAULT_SAVE, highestStage: 9 });
  });
  it.each(['{not json', 'null', '[]', '"x"', '{"highestStage":-2,"codex":[1]}', '{"highestStage":"7","codex":null}'])(
    '손상된 데이터 %s 는 기본값', (raw) => expect(loadProgress(memory(raw))).toEqual(DEFAULT_SAVE));
  it('도감의 이상한 횟수만 버리고 나머지는 살린다', () => {
    expect(loadProgress(memory('{"highestStage":2,"codex":{"owl":4,"duck":-1,"blue":"x"}}')).codex).toEqual({ owl: 4 });
  });
  it('저장소가 막혀 있어도 죽지 않는다', () => {
    const blocked = { getItem() { throw new Error(); }, setItem() { throw new Error(); } };
    expect(loadProgress(blocked)).toEqual(DEFAULT_SAVE);
    expect(saveProgress(DEFAULT_SAVE, blocked)).toBe(false);
  });
  it('클리어하면 다음 레벨이 열리고, 앞 레벨을 다시 깨도 줄지 않는다', () => {
    expect(recordClear(DEFAULT_SAVE, 1).highestStage).toBe(2);
    expect(recordClear({ ...DEFAULT_SAVE, highestStage: 6 }, 1).highestStage).toBe(6);
  });
});

describe('도감', () => {
  it('모을 때마다 횟수가 오르고 원본은 바뀌지 않는다', () => {
    const p = collect(DEFAULT_SAVE, 'owl');
    expect(p.codex).toEqual({ owl: 1 });
    expect(collect(p, 'owl').codex).toEqual({ owl: 2 });
    expect(DEFAULT_SAVE.codex).toEqual({});
  });
  it.each([[0, null], [4, null], [5, 'bronze'], [19, 'bronze'], [20, 'silver'], [49, 'silver'], [50, 'gold'], [999, 'gold']])(
    '%i회 → %s', (count, badge) => expect(badgeOf(count)).toBe(badge));
  it('다음 배지까지의 목표를 알려 준다', () => {
    expect(nextGoal(0)).toBe(5);
    expect(nextGoal(5)).toBe(20);
    expect(nextGoal(50)).toBeNull();
  });
});

describe('하던 판 저장', () => {
  const start = newGame(generateStage(11), stageGoals(11));
  const board = { stage: 11, game: move(start, ...solve(start.state)[0]).game, collected: [{ type: 1, isNew: true, badge: null }], hintsLeft: 2, undosUsed: 1 };
  it('그대로 이어서 할 수 있고 되돌리기도 된다', () => {
    const st = memory();
    saveBoard(board, st);
    const back = loadBoard(st);
    expect(back).toEqual(board);
    expect(undo(back.game).state).toEqual(start.state);
  });
  it('null을 저장하면 지워진다', () => {
    const st = memory();
    saveBoard(board, st);
    saveBoard(null, st);
    expect(loadBoard(st)).toBeNull();
  });
  it.each([
    '{bad', 'null', '[]', '{"stage":11}',
    JSON.stringify({ ...board, stage: 99 }),
    JSON.stringify({ ...board, collected: null }),
    JSON.stringify({ ...board, game: { ...board.game, state: { ...board.game.state, branches: [[99]], veil: [0] } } }),
    JSON.stringify({ ...board, game: { ...board.game, state: { ...board.game.state, veil: [] } } }),
    JSON.stringify({ ...board, game: { ...board.game, history: [{}] } }),
    JSON.stringify({ ...board, game: { ...board.game, goals: { slots: [99, 0], queue: [], gone: [] } } }),
    JSON.stringify({ ...board, game: { ...board.game, goals: undefined } }),
  ])('손상된 판은 버린다 (%#)', (raw) => expect(loadBoard(memory(raw))).toBeNull());
});
