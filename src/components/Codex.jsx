import { useState } from 'react';
import { BADGE_NAMES, badgeOf, nextGoal } from '../game/codex.js';
import { Bird } from './Bird.jsx';
import { Icon } from './Icon.jsx';
import { SPECIES } from './species.js';

function Medal({ count }) {
  const badge = badgeOf(count);
  return badge && <span className={`medal ${badge}`}>{BADGE_NAMES[badge]}</span>;
}

/** 새 도감. 게임 위에 겹쳐 열리므로 하던 판이 그대로 남는다 */
export function Codex({ codex, onClose }) {
  const [open, setOpen] = useState(null); // 자세히 보는 새 번호
  const countOf = (t) => codex[SPECIES[t].id] ?? 0;
  const list = open === null;
  return (
    <div className="overlay sheet" role="dialog" aria-label="새 도감">
      <header className="hud">
        <button className="round" onClick={list ? onClose : () => setOpen(null)} aria-label={list ? '닫기' : '목록으로'}>
          <Icon name={list ? 'close' : 'undo'} />
        </button>
        <h2 className="pill">새 도감 {SPECIES.filter((_, t) => countOf(t)).length}/{SPECIES.length}</h2>
      </header>
      {list ? (
        <div className="codex">
          {SPECIES.map((s, t) => {
            const count = countOf(t);
            return (
              <button key={s.id} className={count ? 'entry' : 'entry unknown'} onClick={() => setOpen(t)}>
                <Bird type={t} label="" />
                <b>{count ? s.name : '?'}</b>
                <small>{count ? `${count}번` : '아직 못 만났어요'}</small>
                <Medal count={count} />
              </button>
            );
          })}
        </div>
      ) : <Detail type={open} count={countOf(open)} />}
    </div>
  );
}

function Detail({ type, count }) {
  const { name, intro } = SPECIES[type];
  if (!count) {
    return (
      <div className="detail unknown">
        <Bird type={type} label="" />
        <h3>?</h3>
        <p>여섯 마리를 한 가지에 모으면 만날 수 있어요.</p>
      </div>
    );
  }
  const goal = nextGoal(count);
  return (
    <div className="detail">
      <Bird type={type} art="done" label="" />
      <h3>{name} <Medal count={count} /></h3>
      <p>{intro}</p>
      <p className="count">
        지금까지 {count}번 모았어요. {goal ? `${goal - count}번 더 모으면 ${BADGE_NAMES[badgeOf(goal)]}배지를 받아요.` : '배지를 모두 받았어요.'}
      </p>
    </div>
  );
}
