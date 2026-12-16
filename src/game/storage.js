// LocalStorage 저장. 접근 불가/손상 데이터는 기본값으로 안전하게 처리한다.
import { SPECIES } from '../components/species.js';
import { MAX_STAGE } from './generator.js';
import { NESTS } from './goals.js';
import { BASKETS, CAPACITY } from './rules.js';

const KEY = 'birdSorting:v1';
const BOARD_KEY = 'birdSorting:board:v2'; // 레벨 구성이 바뀌면 올린다 (예전 판을 이어서 하지 않게)

// highestStage: 열린 가장 높은 레벨, codex: { 새 id: 모은 횟수 }, undoLimit: 되돌리기 횟수 제한을 켰는가
export const DEFAULT_SAVE = { highestStage: 1, codex: {}, undoLimit: false };

const isCount = (n) => Number.isInteger(n) && n >= 1;

export function loadProgress(storage) {
  try {
    const data = JSON.parse((storage ?? globalThis.localStorage).getItem(KEY)) ?? {};
    return {
      highestStage: isCount(data.highestStage) ? data.highestStage : 1,
      codex: Object.fromEntries(Object.entries(data.codex ?? {}).filter(([id, n]) => Number.isNaN(Number(id)) && isCount(n))),
      undoLimit: data.undoLimit === true,
    };
  } catch {
    return { ...DEFAULT_SAVE };
  }
}

function write(key, value, storage) {
  try {
    (storage ?? globalThis.localStorage).setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export const saveProgress = (progress, storage) => write(KEY, progress, storage);

/** 하던 판을 저장한다. board = { stage, game, collected, hintsLeft, undosUsed }, null이면 지운다 */
export const saveBoard = (board, storage) => write(BOARD_KEY, board, storage);

const isType = (t) => Number.isInteger(t) && t >= 0 && t < SPECIES.length;
const isSize = (n) => Number.isInteger(n) && n >= 0;
const isState = ({ branches, basket, veil }) =>
  branches.every((b) => b.length <= CAPACITY && b.every(isType))
  && veil.length === branches.length && veil.every(isSize)
  && basket.length === BASKETS && basket.every((b) => b === null || isType(b));

const isGoals = ({ slots, queue, gone }) =>
  slots.length === NESTS && slots.every((t) => t === null || isType(t)) && queue.every(isType) && gone.every(isSize);

/** 하던 판을 불러온다. 없거나 손상됐으면 null */
export function loadBoard(storage) {
  try {
    const board = JSON.parse((storage ?? globalThis.localStorage).getItem(BOARD_KEY));
    const { stage, game, collected, hintsLeft, undosUsed } = board;
    const ok = isCount(stage) && stage <= MAX_STAGE
      && [game.initial, game.state, ...game.history.map((h) => h.state)].every(isState)
      && [game.firstGoals, game.goals, ...game.history.map((h) => h.goals)].every(isGoals)
      && [game.moves, hintsLeft, undosUsed, ...game.history.map((h) => h.moves)].every(isSize)
      && collected.every((c) => isType(c.type));
    return ok ? board : null;
  } catch {
    return null;
  }
}

/** 클리어 기록 반영 → 새 progress (다음 레벨이 열린다) */
export function recordClear(progress, stage) {
  return { ...progress, highestStage: Math.max(progress.highestStage, stage + 1) };
}
