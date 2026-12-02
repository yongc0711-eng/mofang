import { useRef, useState, type PointerEvent } from 'react';
import { squareAmounts, squarePiece, type SquareState } from '../lib/squareOne';

type Point = [number, number, number];
type Face = { points: Point[]; color: string };
type Prism = { faces: Face[]; center: Point };
const stepAngle = Math.PI / 6;
const originAngle = 6.5 * stepAngle;
const sliceAxis = originAngle + 9 * stepAngle;
const side = { f: 'var(--cube-f)', b: 'var(--cube-b)', l: 'var(--cube-l)', r: 'var(--cube-r)' };
const core = 'var(--puzzle-core)';
const initialView = { yaw: .62, pitch: .56 };
const mean = (points: Point[]): Point => points.reduce<Point>((sum, p) =>
  [sum[0] + p[0] / points.length, sum[1] + p[1] / points.length, sum[2] + p[2] / points.length], [0, 0, 0]);
const sub = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Point, b: Point): Point => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const dot = (a: Point, b: Point) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
const centerAngle = (slot: number) => originAngle + (slot < 12 ? 1 : -1) * ((slot % 12) + .5) * stepAngle;

function rim(angle: number): Point {
  const x = Math.sin(angle), z = -Math.cos(angle), largest = Math.max(Math.abs(x), Math.abs(z));
  return [x / largest, 0, z / largest];
}

function rotateLayer([x, y, z]: Point, angle: number): Point {
  const c = Math.cos(angle), s = Math.sin(angle);
  return [x*c-z*s, y, x*s+z*c];
}

// Rodrigues rotation around the horizontal spindle through the moving half.
function rotateSlice(point: Point, angle: number): Point {
  const axis: Point = [Math.sin(sliceAxis), 0, -Math.cos(sliceAxis)];
  const perpendicular = cross(axis, point), along = dot(axis, point);
  const c = Math.cos(angle), s = Math.sin(angle);
  return point.map((value, i) => value*c + perpendicular[i]*s + axis[i]*along*(1-c)) as Point;
}

function prism(outline: Point[], low: number, high: number, upper: string, lower: string): Prism {
  const bottom = outline.map<Point>(([x,,z]) => [x,low,z]);
  const top = outline.map<Point>(([x,,z]) => [x,high,z]);
  const faces: Face[] = [{ points: top, color: upper }, { points: bottom, color: lower }];
  for (let i = 0; i < outline.length; i++) {
    const next = (i + 1) % outline.length;
    const [x,,z] = mean([outline[i], outline[next]]);
    const color = Math.abs(x) > .999 ? (x > 0 ? side.r : side.l) : Math.abs(z) > .999 ? (z > 0 ? side.f : side.b) : core;
    faces.push({ points: [top[i], top[next], bottom[next], bottom[i]], color });
  }
  return { faces, center: mean([...top, ...bottom]) };
}

const pieces: { slot: number; prism: Prism }[] = [];
for (let slot = 0; slot < 24; slot++) {
  if (squarePiece(slot) !== slot) continue;
  const upper = slot < 12, sign = upper ? 1 : -1;
  const width = slot % 12 < 11 && squarePiece(slot + 1) === slot ? 2 : 1;
  const start = originAngle + sign * (slot % 12) * stepAngle;
  const outline: Point[] = [[0,0,0], rim(start)];
  if (width === 2) outline.push(rim(start + sign * stepAngle));
  outline.push(rim(start + sign * width * stepAngle));
  pieces.push({ slot, prism: prism(outline, upper ? .32 : -1, upper ? 1 : -.32,
    upper ? 'var(--cube-u)' : core, upper ? core : 'var(--cube-d)') });
}

const equator = [0, 1].map(half => {
  const start = originAngle + half * Math.PI;
  const outline = [rim(start)];
  for (let k = 0; k < 4; k++) {
    const angle = Math.PI / 4 + k * Math.PI / 2;
    const distance = (angle - start + Math.PI * 4) % (2 * Math.PI);
    if (distance > 0 && distance < Math.PI) outline.push(rim(angle));
  }
  outline.sort((a, b) => {
    const offset = ([x,,z]: Point) => (Math.atan2(x, -z) - start + Math.PI*4 + 1e-8) % (Math.PI*2);
    return offset(a) - offset(b);
  });
  outline.push(rim(start + Math.PI));
  return prism(outline, -.32, .32, core, core);
});

export function SquareShape({ state, move, fraction, staticPreview = false }: {
  state: SquareState; move: string; fraction: number; staticPreview?: boolean;
}) {
  const [view, setView] = useState(initialView);
  const drag = useRef<{ id: number; x: number; y: number; yaw: number; pitch: number } | null>(null);
  const cy = Math.cos(view.yaw), sy = Math.sin(view.yaw), cp = Math.cos(view.pitch), sp = Math.sin(view.pitch);
  const eye: Point = [sy*cp, sp, cy*cp];
  const faces: { xy: string; depth: number; color: string }[] = [];

  function draw(solid: Prism, transform: (p: Point) => Point) {
    const center = transform(solid.center);
    for (const face of solid.faces) {
      const pts = face.points.map(transform);
      const centroid = mean(pts), normal = cross(sub(pts[1],pts[0]), sub(pts[2],pts[0]));
      if (dot(normal, sub(centroid, center)) * dot(normal, eye) <= 0) continue;
      const xy = pts.map(([x,y,z]) => `${(cy*x-sy*z)*46},${(sp*(sy*x+cy*z)-cp*y)*46}`).join(' ');
      const outward = Math.sign(dot(normal, sub(centroid, center)));
      const normalY = outward * normal[1] / Math.hypot(...normal);
      const color = normalY > .85 ? `color-mix(in srgb, ${face.color} 96%, var(--cube-d))` : face.color;
      faces.push({ xy, depth: dot(centroid, eye), color });
    }
  }
  const [up, down] = move && move !== '/' ? squareAmounts(move) : [0,0];
  for (const piece of pieces) {
    const dest = state.wedges.indexOf(piece.slot);
    const flipped = (dest < 12) !== (piece.slot < 12);
    const fromAngle = flipped ? 2*sliceAxis - centerAngle(piece.slot) : centerAngle(piece.slot);
    const rotation = centerAngle(dest) - fromAngle + (dest < 12 ? up : -down) * stepAngle * fraction;
    const slicing = move === '/' && dest >= 6 && dest < 18;
    draw(piece.prism, point => {
      const p = rotateLayer(flipped ? rotateSlice(point, Math.PI) : point, rotation);
      return slicing ? rotateSlice(p, Math.PI*fraction) : p;
    });
  }
  draw(equator[0], p => p);
  draw(equator[1], p => rotateSlice(p, Math.PI * (Number(state.middleFlipped) + (move === '/' ? fraction : 0))));
  faces.sort((a, b) => a.depth - b.depth);
  function orbit(e: PointerEvent<SVGSVGElement>) {
    const start = drag.current;
    if (start?.id !== e.pointerId) return;
    setView({ yaw: start.yaw - (e.clientX - start.x) * .012,
      pitch: Math.max(-1.5, Math.min(1.5, start.pitch + (e.clientY - start.y)*.012)) });
  }
  return <svg viewBox="-98 -91 196 182" className={staticPreview ? 'square-case-preview' : 'side-stage-svg'}
    role="img" aria-label={staticPreview ? 'Square-1 起手图解' : '可拖动的 Square-1 立体模型'}
    data-shape={state.wedges.join(',')} data-middle-flipped={state.middleFlipped} onPointerDown={staticPreview ? undefined : e => {
      if (!e.isPrimary || e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, ...view };
    }} onPointerMove={staticPreview ? undefined : orbit} onLostPointerCapture={staticPreview ? undefined : () => { drag.current = null; }}
    onDoubleClick={staticPreview ? undefined : () => setView(initialView)}>
    {faces.map((face, i) => <polygon key={i} points={face.xy} fill={face.color} stroke={core} strokeWidth="1.1" strokeLinejoin="round" />)}
  </svg>;
}
