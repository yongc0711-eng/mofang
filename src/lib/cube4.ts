import { FACES, type Face, type Vec } from './cube';

// 偶数阶层坐标取 -3、-1、1、3。每个面从正面看按行读取，与三阶的展开图方向相同。
function position(face: Face, row: number, col: number): Vec {
  const x = 2 * col - 3, y = 3 - 2 * row;
  switch (face) {
    case 'U': return [x, 3, -y];
    case 'D': return [x, -3, y];
    case 'F': return [x, y, 3];
    case 'B': return [-x, y, -3];
    case 'R': return [3, y, -x];
    case 'L': return [-3, y, x];
  }
}
const normals: Record<Face, Vec> = { U:[0,1,0], D:[0,-1,0], F:[0,0,1], B:[0,0,-1], R:[1,0,0], L:[-1,0,0] };
const stickers = FACES.flatMap(face => Array.from({length:16}, (_, i) => ({
  face, p: position(face, Math.floor(i / 4), i % 4), n: normals[face],
})));
const destinations = new Map(stickers.map(({p,n}, i) => [`${p}|${n}`, i]));
const rotate = ([x,y,z]: Vec, axis: number): Vec =>
  axis === 0 ? [x,z,-y] : axis === 1 ? [-z,y,x] : [y,-x,z];

function turn(state: Face[], token: string, inverse: boolean): Face[] {
  const match = /^(2)?([URFDLB])(w)?(2|')?$/.exec(token);
  if (!match || (match[1] && match[3])) throw new Error(`无效四阶转法 ${token}`);
  const [,inner,face,wide,suffix] = match;
  const normal = normals[face as Face];
  const axis = normal.findIndex(v => v !== 0);
  const sign = normal[axis];
  const amount = suffix === '2' ? 2 : suffix === "'" ? -1 : 1;
  const quarters = (4 + amount * sign * (inverse ? -1 : 1)) % 4;
  const next = [...state];
  stickers.forEach(({p,n}, i) => {
    const layer = p[axis] * sign;
    if (!(inner ? layer === 1 : layer === 3 || (wide && layer === 1))) return;
    let point = p, direction = n;
    for (let k = 0; k < quarters; k++) {
      point = rotate(point, axis);
      direction = rotate(direction, axis);
    }
    next[destinations.get(`${point}|${direction}`)!] = state[i];
  });
  return next;
}

export function fourSetup(alg: string): string {
  return alg.trim().split(/\s+/).reverse().map(token => {
    if (token.endsWith('2')) return token;
    return token.endsWith("'") ? token.slice(0, -1) : token + "'";
  }).join(' ');
}

export function fourFrames(alg: string): Face[][] {
  const steps = alg.trim().split(/\s+/);
  const solved = stickers.map(s => s.face);
  const start = [...steps].reverse().reduce((state, token) => turn(state, token, true), solved);
  const frames = [start];
  for (const token of steps) frames.push(turn(frames[frames.length-1], token, false));
  return frames;
}
