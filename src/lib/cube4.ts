import { FACES, invertMoves, type Face, type Vec, type Move, type State } from './cube';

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
export const STICKERS4 = FACES.flatMap((face, index) => Array.from({length:16}, (_, i) => ({
  id: index * 16 + i, face, p: position(face, Math.floor(i / 4), i % 4), n: normals[face],
})));
const destinations = new Map(STICKERS4.map(({p,n}, i) => [`${p}|${n}`, i]));
const rotate = ([x,y,z]: Vec, axis: number): Vec =>
  axis === 0 ? [x,z,-y] : axis === 1 ? [-z,y,x] : [y,-x,z];

// 动画和贴纸置换共同使用该层定义，2R 是单独的内层，Rw 是右侧两层。
export function moveGeometry4(move: Move) {
  const rotation = ['x','y','z'].indexOf(move.base);
  const face = rotation >= 0 ? ['R','U','F'][rotation] : move.base.replace(/^2|w$/g, '');
  const normal = normals[face as Face];
  if (!normal) throw new Error(`无效四阶转法 ${move.base}`);
  const axis = normal.findIndex(value => value !== 0) as 0 | 1 | 2;
  const sign = normal[axis];
  const layers = rotation >= 0 ? [-3,-1,1,3] : move.base.startsWith('2') ? [sign]
    : move.base.endsWith('w') ? [sign, 3*sign] : [3*sign];
  const turns = move.amount === 3 ? -1 : move.amount;
  return { axis, layers, quarters: (4 + turns * sign) % 4, angle: -turns * sign * Math.PI / 2 };
}

export function parseAlg4(alg: string): Move[] {
  return alg.trim() ? alg.trim().split(/\s+/).map(token => {
    const match = /^(2[URFDLB]|[URFDLB]w?|[xyz])(2|')?$/.exec(token);
    if (!match) throw new Error(`无效四阶转法 ${token}`);
    return { base: match[1], amount: match[2] === '2' ? 2 : match[2] ? 3 : 1 };
  }) : [];
}

export const solved4 = () => STICKERS4.map(s => s.id);
export function applyMove4(state: State, move: Move): State {
  const { axis, layers, quarters } = moveGeometry4(move);
  const next = [...state];
  STICKERS4.forEach(({p,n,id}) => {
    if (!layers.includes(p[axis])) return;
    let point = p, direction = n;
    for (let k = 0; k < quarters; k++) {
      point = rotate(point, axis);
      direction = rotate(direction, axis);
    }
    next[destinations.get(`${point}|${direction}`)!] = state[id];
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
  const steps = parseAlg4(alg);
  const start = invertMoves(steps).reduce(applyMove4, solved4());
  const frames = [start];
  for (const move of steps) frames.push(applyMove4(frames[frames.length-1], move));
  return frames.map(frame => frame.map(id => STICKERS4[id].face));
}
