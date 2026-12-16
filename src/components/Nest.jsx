import { uiArt } from '../assets.js';
import { Bird } from './Bird.jsx';
import { SPECIES } from './species.js';

/** 맨 위의 "모을 새" 둥지. 이 종류 6마리가 모이면 이리로 날아온다. type: 목표 종류, 더 없으면 null */
export function Nest({ index, type, slotRef }) {
  return (
    <span className="nest" role="img" aria-label={`모을 새 ${index + 1}: ${type === null ? '없음' : SPECIES[type].name}`}>
      <img src={uiArt('nest', 'back')} alt="" draggable="false" />
      <span className="nslot" ref={(el) => slotRef('nest', index, el)}>
        {type !== null && <span className="goal" key={type}><Bird type={type} label="" /></span>}
      </span>
      <img src={uiArt('nest', 'front')} alt="" draggable="false" />
    </span>
  );
}
