import {
  BufferAttribute, Color, Mesh, MeshBasicMaterial, ShaderMaterial, Vector3,
  type BufferGeometry, type Material,
} from 'three';
import type { TwistyPlayer } from 'cubing/twisty';
import { stickerColorVariable } from '../lib/puzzleAppearance';
import type { CubeFinish } from './CubeScene';

// Each PG facelet is a triangle fan. Store the distances to the polygon's perimeter,
// so the finish rounds the actual cut edges without ever outlining a triangle seam.
function prepareFacelets(geometry: BufferGeometry) {
  const points = geometry.getAttribute('position');
  const edgeA = new Float32Array(points.count * 3).fill(2);
  const edgeB = new Float32Array(points.count * 3).fill(2);
  const offsets = new Float32Array(points.count * 3);
  const point = (i: number) => new Vector3().fromBufferAttribute(points, i);
  for (let first = 0; first < points.count;) {
    const origin = point(first);
    let end = first + 3;
    const corners = [origin, point(first + 1), point(first + 2)];
    while (end < points.count && point(end).equals(origin) && point(end + 1).equals(corners[corners.length - 1])) {
      corners.push(point(end + 2));
      end += 3;
    }
    const center = corners.reduce((p, corner) => p.add(corner), new Vector3()).divideScalar(corners.length);
    const radius = Math.max(...corners.map(p => p.distanceTo(center)));
    if (radius > 0 && corners.length <= 6) {
      const normal = corners[1].clone().sub(origin).cross(corners[2].clone().sub(origin)).normalize();
      const inward = corners.map((a, i) => normal.clone().cross(corners[(i+1) % corners.length].clone().sub(a)).normalize());
      for (let i = first; i < end; i++) {
        const p = point(i);
        p.clone().sub(center).divideScalar(radius).toArray(offsets, i * 3);
        for (let edge = 0; edge < corners.length; edge++) {
          const distance = p.clone().sub(corners[edge]).dot(inward[edge]) / radius;
          (edge < 3 ? edgeA : edgeB)[i * 3 + edge % 3] = distance;
        }
      }
    }
    first = end;
  }
  geometry.computeVertexNormals();
  geometry.setAttribute('rimA', new BufferAttribute(edgeA, 3));
  geometry.setAttribute('rimB', new BufferAttribute(edgeB, 3));
  geometry.setAttribute('faceOffset', new BufferAttribute(offsets, 3));
}

function stickerMaterial(geometry: BufferGeometry, css: CSSStyleDeclaration) {
  const colors = geometry.getAttribute('color');
  const sources = new Map<string, Vector3>();
  for (let i = 0; i < colors.count; i += 3) {
    const rgb = new Vector3().fromBufferAttribute(colors, i);
    const hex = '#' + rgb.toArray().map(n => Math.round(n * 255).toString(16).padStart(2, '0')).join('');
    if (stickerColorVariable(hex)) sources.set(hex, rgb);
  }
  const palette = [...sources.keys()].map(hex => {
    const value = css.getPropertyValue(stickerColorVariable(hex)!).trim();
    // The cubing renderer uses a linear output framebuffer for its sRGB vertex colours.
    return new Color(value || hex).convertLinearToSRGB();
  });
  return new ShaderMaterial({
    vertexColors: true,
    defines: { COLOR_COUNT: Math.max(1, palette.length) },
    uniforms: {
      source: { value: palette.length ? [...sources.values()] : [new Vector3(-1,-1,-1)] },
      palette: { value: palette.length ? palette : [new Color()] },
      gloss: { value: 1 },
    },
    vertexShader: `
      attribute vec3 rimA, rimB, faceOffset;
      uniform vec3 source[COLOR_COUNT], palette[COLOR_COUNT];
      varying vec3 pigment, edgeA, edgeB, faceNormal, bend, surfacePosition;
      void main() {
        pigment = color;
        for (int i = 0; i < COLOR_COUNT; i++) {
          if (distance(color, source[i]) < 0.003) pigment = palette[i];
        }
        edgeA = rimA;
        edgeB = rimB;
        faceNormal = normalize(normalMatrix * normal);
        bend = normalize(normalMatrix * normalize(faceOffset));
        surfacePosition = mat3(modelViewMatrix) * position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform float gloss;
      varying vec3 pigment, edgeA, edgeB, faceNormal, bend, surfacePosition;
      void main() {
        float edges[6];
        edges[0]=edgeA.x; edges[1]=edgeA.y; edges[2]=edgeA.z;
        edges[3]=edgeB.x; edges[4]=edgeB.y; edges[5]=edgeB.z;
        float nearest=2.0, second=2.0;
        for (int i=0; i<6; i++) {
          second = min(second, max(nearest, edges[i]));
          nearest = min(nearest, edges[i]);
        }
        float corner = length(max(vec2(0.0), 0.12 - vec2(nearest, second)));
        if (corner > 0.12) discard;
        float bevel = 1.0 - smoothstep(0.0, 0.105, nearest);
        vec3 n = normalize(faceNormal + bend * (0.23 + 0.72 * bevel));
        vec3 light = normalize(vec3(-0.5, 0.8, 0.65));
        float diffuse = 0.88 + 0.15 * max(0.0, dot(n, light));
        // Wide studio light reflected in the gently convex faces and the rounded edge.
        vec3 halfVector = normalize(vec3(-0.15, 0.79, 0.57) - surfacePosition * 0.31);
        float windowLight = pow(max(0.0, dot(n, halfVector)), 13.0);
        float rimLight = bevel * smoothstep(0.12, 0.85, dot(n, light));
        float fill = 0.065 + 0.09 * max(0.0, n.z) + 0.085 * smoothstep(-0.6, 0.8, surfacePosition.y);
        float reflection = clamp(fill + gloss * (windowLight * 0.57 + rimLight * 0.26), 0.0, 0.84);
        gl_FragColor = vec4(mix(pigment * diffuse, vec3(1.0), reflection), 1.0);
      }`,
  });
}

/** Restyle the two meshes (stationary and moving) that share the animated facelet buffer. */
export function fitPuzzleSurface(object: Awaited<ReturnType<TwistyPlayer['experimentalCurrentThreeJSPuzzleObject']>>, finish: CubeFinish) {
  const css = getComputedStyle(document.documentElement);
  const surfaces = new Map<BufferGeometry, ShaderMaterial>();
  const originals = new Map<Mesh, Material[]>();
  const shell = new MeshBasicMaterial({ color: css.getPropertyValue('--puzzle-core').trim() });
  shell.color.convertLinearToSRGB();
  object.traverse(child => {
    // cubing imports individual three/src classes. Match Three's runtime mesh flag across both module paths.
    if (!('isMesh' in child) || !child.isMesh) return;
    const mesh = child as unknown as Mesh;
    if (!Array.isArray(mesh.material) || !mesh.geometry.hasAttribute('color')) return;
    let surface = surfaces.get(mesh.geometry);
    if (!surface) {
      prepareFacelets(mesh.geometry);
      surface = stickerMaterial(mesh.geometry, css);
      surface.uniforms.gloss.value = finish === 'uv' ? 1 : 0.16;
      surfaces.set(mesh.geometry, surface);
    }
    originals.set(mesh, mesh.material);
    mesh.material = mesh.material.map(material => {
      if (!material.visible) return material;
      return material.vertexColors ? surface : shell;
    });
  });
  return {
    setFinish(value: CubeFinish) {
      for (const surface of surfaces.values()) surface.uniforms.gloss.value = value === 'uv' ? 1 : 0.16;
    },
    dispose() {
      for (const [mesh, materials] of originals) mesh.material = materials;
      for (const surface of surfaces.values()) surface.dispose();
      shell.dispose();
    },
  };
}
