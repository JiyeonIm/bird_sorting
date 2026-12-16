import { BIRD_STATES, birdArt, uiArt } from '../assets.js';
import { SPECIES } from './species.js';

/** 새 그림 한 장. art: idle | selected | done | fly */
export function Bird({ type, art = 'idle', className = '', style, label = SPECIES[type].name }) {
  return <img className={`bird ${className}`} style={style} src={birdArt(type, art)} alt={label} draggable="false" />;
}

export function Egg() {
  return <img className="bird egg" src={uiArt('egg', 'idle')} alt="알" draggable="false" />;
}

/** 알이 깨지는 연출. 드러난 새 위에 잠깐 겹친다 */
export function EggBurst() {
  return (
    <>
      <img className="burst crack" src={uiArt('egg', 'crack')} alt="" />
      <img className="burst broken" src={uiArt('egg', 'broken')} alt="" />
    </>
  );
}

/** 처음 쓰이는 순간 깜빡이지 않도록 그림을 미리 받아 둔다 */
export function preloadArt(types) {
  const urls = [uiArt('egg', 'idle'), uiArt('egg', 'crack'), uiArt('egg', 'broken')];
  for (let t = 0; t < types; t++) for (const s of BIRD_STATES) urls.push(birdArt(t, s));
  for (const url of new Set(urls)) new Image().src = url;
}
