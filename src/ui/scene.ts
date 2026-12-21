import { computeCameraEye } from '../camera/camera';
import { createMapView, type MapView } from '../map/renderer';
import { createPlayerView, type PlayerView } from '../player/renderer';
import type { CameraState, MapData, PlayerState, SceneRenderer } from '../types';
import {
  FLOATS_PER_VERT,
  compileShader,
  mat4Identity,
  mat4LookAt,
  mat4Multiply,
  mat4Perspective,
  type GpuMesh,
  type Mat4,
} from './gl';
import { createTextureAtlas, type TextureAtlas } from './textures';

const VERT_SRC = `
attribute vec3 aPos;
attribute vec3 aNormal;
attribute vec2 aUv;
attribute vec3 aColor;

uniform mat4 uViewProj;
uniform mat4 uModel;

varying vec3 vNormal;
varying vec2 vUv;
varying vec3 vColor;
varying vec3 vWorldPos;

void main() {
  vec4 wp = uModel * vec4(aPos, 1.0);
  vWorldPos = wp.xyz;
  vNormal = normalize(mat3(uModel[0].xyz, uModel[1].xyz, uModel[2].xyz) * aNormal);
  vUv = aUv;
  vColor = aColor;
  gl_Position = uViewProj * wp;
}
`;

const FRAG_SRC = `
precision mediump float;

varying vec3 vNormal;
varying vec2 vUv;
varying vec3 vColor;
varying vec3 vWorldPos;

uniform sampler2D uTex;
uniform vec3 uCamPos;
uniform vec3 uFogColor;
uniform float uEmissive;

void main() {
  vec4 texel = texture2D(uTex, vUv);
  vec3 base = texel.rgb * vColor;

  vec3 sunDir = normalize(vec3(0.58, 0.78, 0.42));
  float ndl = max(dot(normalize(vNormal), sunDir), 0.0);
  float hemi = 0.5 + 0.5 * normalize(vNormal).y;
  vec3 ambient = mix(vec3(0.46, 0.36, 0.31), vec3(0.68, 0.64, 0.58), hemi);
  vec3 sunLight = vec3(0.64, 0.55, 0.42) * ndl;
  vec3 lit = base * (ambient + sunLight);

  vec3 color = mix(lit, base * 1.15, uEmissive);

  float dist = length(vWorldPos.xz - uCamPos.xz);
  float fog = smoothstep(42.0, 96.0, dist);
  color = mix(color, uFogColor, fog);

  gl_FragColor = vec4(color, 1.0);
}
`;

/**
 * WebGL scene renderer implementing `SceneRenderer`.
 * Sets up the shader program, procedural texture atlas, static city map meshes,
 * and player scooter meshes, then draws each frame from `(player, camera, dt)`.
 */
export function createGameScene(
  canvas: HTMLCanvasElement,
  mapData: MapData
): SceneRenderer {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
  if (!gl) {
    throw new Error('WebGL is required to render the 3D scene.');
  }

  const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
  const program = gl.createProgram()!;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) || 'Shader program link failed');
  }
  gl.useProgram(program);

  const aPos = gl.getAttribLocation(program, 'aPos');
  const aNormal = gl.getAttribLocation(program, 'aNormal');
  const aUv = gl.getAttribLocation(program, 'aUv');
  const aColor = gl.getAttribLocation(program, 'aColor');

  const uViewProj = gl.getUniformLocation(program, 'uViewProj')!;
  const uModel = gl.getUniformLocation(program, 'uModel')!;
  const uCamPos = gl.getUniformLocation(program, 'uCamPos')!;
  const uFogColor = gl.getUniformLocation(program, 'uFogColor')!;
  const uEmissive = gl.getUniformLocation(program, 'uEmissive')!;
  const uTex = gl.getUniformLocation(program, 'uTex')!;

  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  gl.cullFace(gl.BACK);

  const atlas: TextureAtlas = createTextureAtlas(gl);
  const mapView: MapView = createMapView(gl, mapData);
  const playerView: PlayerView = createPlayerView(gl);

  gl.uniform1i(uTex, 0);
  gl.uniform3f(uFogColor, 0.94, 0.85, 0.69);

  const drawMeshes = (meshes: GpuMesh[], model: Mat4, emissive: number): void => {
    gl.uniformMatrix4fv(uModel, false, model);
    gl.uniform1f(uEmissive, emissive);

    const stride = FLOATS_PER_VERT * 4;
    for (const m of meshes) {
      gl.bindTexture(gl.TEXTURE_2D, atlas[m.tex]);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.buffer);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, stride, 0);
      gl.enableVertexAttribArray(aNormal);
      gl.vertexAttribPointer(aNormal, 3, gl.FLOAT, false, stride, 12);
      gl.enableVertexAttribArray(aUv);
      gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, stride, 24);
      gl.enableVertexAttribArray(aColor);
      gl.vertexAttribPointer(aColor, 3, gl.FLOAT, false, stride, 32);
      gl.drawArrays(gl.TRIANGLES, 0, m.vertexCount);
    }
  };

  const resize = (): void => {
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(320, rect.width || window.innerWidth);
    const cssH = Math.max(180, rect.height || window.innerHeight);
    // Crisp retro resolution so 64x64 bricks & roof tiles stay sharp
    const targetH = 360;
    const aspect = cssW / cssH;
    const targetW = Math.max(320, Math.round(targetH * aspect));

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
  };

  const onResize = () => resize();
  window.addEventListener('resize', onResize);
  resize();

  return {
    resize,

    resetEffects(): void {
      playerView.resetEffects();
    },

    render(player: PlayerState, camera: CameraState, dt: number): void {
      const { eye, target } = computeCameraEye(camera, player);

      const aspect = canvas.width / canvas.height;
      const proj = mat4Perspective((48 * Math.PI) / 180, aspect, 0.4, 180);
      const view = mat4LookAt(eye.x, eye.y, eye.z, target.x, target.y, target.z);
      const viewProj = mat4Multiply(proj, view);

      gl.clearColor(0.94, 0.85, 0.69, 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      gl.useProgram(program);
      gl.uniformMatrix4fv(uViewProj, false, viewProj);
      gl.uniform3f(uCamPos, eye.x, eye.y, eye.z);

      // 1. Static & emissive 3D city map
      const ident = mat4Identity();
      drawMeshes(mapView.staticMeshes, ident, 0.0);
      drawMeshes(mapView.emissiveMeshes, ident, 0.82);

      // 2. Player scooter + courier + exhaust puffs
      playerView.draw(player, dt, drawMeshes);
    },

    dispose(): void {
      window.removeEventListener('resize', onResize);
    },
  };
}
