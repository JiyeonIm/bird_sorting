import { describe, expect, it } from 'vitest';
import { move, newGame, restart, undo } from './game.js';
import { fillNests, newGoals } from './goals.js';
import { createState } from './rules.js';

const six = (t) => Array(6).fill(t);
const S = (...branches) => createState(branches);

describe('모을 새 (맨 위 둥지 두 칸)', () => {
  it('앞의 둘이 둥지에 보이고 나머지는 차례를 기다린다', () => {
    expect(newGoals([3, 1, 2])).toEqual({ slots: [3, 1], queue: [2], gone: [] });
    expect(newGoals([3])).toEqual({ slots: [3, null], queue: [], gone: [] });
  });
  it('둥지의 종류가 모이면 둥지로 떠나 가지가 사라지고 다음 목표가 나온다', () => {
    const { goals, trips } = fillNests(newGoals([0, 1, 2]), S(six(1), [0, 2]));
    expect(goals).toEqual({ slots: [0, 2], queue: [], gone: [0] });
    expect(trips).toEqual([{ branch: 0, slot: 1, type: 1, next: 2 }]);
  });
  it('차례가 아닌 종류는 가지에서 기다리다가 차례가 오면 저절로 떠난다', () => {
    const start = newGoals([0, 1, 2]);
    expect(fillNests(start, S(six(2), [0])).goals).toEqual(start);
    const { goals, trips } = fillNests(start, S(six(2), six(0)));
    expect(trips.map((t) => t.branch)).toEqual([1, 0]);
    expect(goals).toEqual({ slots: [null, 1], queue: [], gone: [1, 0] });
  });
  it('같은 종류 두 묶음은 둥지 하나에 한 묶음씩 간다', () => {
    const { goals, trips } = fillNests(newGoals([0, 1, 0]), S(six(0), six(0)));
    expect(trips.map((t) => t.branch)).toEqual([0, 1]);
    expect(goals.slots).toEqual([null, 1]);
  });
  it('이미 떠난 가지는 다시 세지 않고, 입력은 바뀌지 않는다', () => {
    const goals = { slots: [0, 1], queue: [], gone: [0] };
    const before = structuredClone(goals);
    expect(fillNests(goals, S(six(0), [1])).trips).toEqual([]);
    fillNests(goals, S(six(0), six(1)));
    expect(goals).toEqual(before);
  });
});

describe('판 진행과 둥지', () => {
  const g0 = newGame(S([0, 0, 0, 0, 0], [1, 0], [1, 1, 1, 1, 1]), [1, 0]);
  it('이동으로 완성되면 떠날 새를 알려 주고, 되돌리면 가지와 목표도 돌아온다', () => {
    const r = move(g0, 1, 0);
    expect(r.trips).toEqual([{ branch: 0, slot: 1, type: 0, next: null }]);
    expect(r.game.goals.gone).toEqual([0]);
    expect(undo(r.game).goals).toEqual(g0.goals);
    expect(restart(r.game).goals).toEqual(g0.goals);
    const end = move(r.game, 1, 2).game;
    expect(end.cleared).toBe(true);
    expect(end.goals).toEqual({ slots: [null, null], queue: [], gone: [0, 2] });
  });
});
