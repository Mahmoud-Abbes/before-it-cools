import type { CityMapData, RenderFrame, SceneCallbacks } from '../types';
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
import { createMapView, type MapView } from './mapView';
import { createPlayerView, type PlayerView } from './playerView';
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
 * UI Scene container that groups the plain city map (`mapView`) and player (`playerView`).
 * Consumes read-only `RenderFrame` snapshots from the game engine and renders them.
 */
export class GameScene {
  private canvas: HTMLCanvasElement;
  private gl: WebGLRenderingContext;
  private program: WebGLProgram;
  private atlas: TextureAtlas;
  private mapView: MapView;
  private playerView: PlayerView;
  private hintEl: HTMLElement | null;

  private aPos: number;
  private aNormal: number;
  private aUv: number;
  private aColor: number;
  private uViewProj: WebGLUniformLocation;
  private uModel: WebGLUniformLocation;
  private uCamPos: WebGLUniformLocation;
  private uFogColor: WebGLUniformLocation;
  private uEmissive: WebGLUniformLocation;
  private uTex: WebGLUniformLocation;

  constructor(
    canvas: HTMLCanvasElement,
    mapData: CityMapData,
    hintEl: HTMLElement | null = null,
    callbacks: SceneCallbacks = {}
  ) {
    this.canvas = canvas;
    this.hintEl = hintEl;

    const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
    if (!gl) {
      throw new Error('WebGL is required to render the 3D scene.');
    }
    this.gl = gl;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(prog) || 'Shader program link failed');
    }
    this.program = prog;
    gl.useProgram(prog);

    this.aPos = gl.getAttribLocation(prog, 'aPos');
    this.aNormal = gl.getAttribLocation(prog, 'aNormal');
    this.aUv = gl.getAttribLocation(prog, 'aUv');
    this.aColor = gl.getAttribLocation(prog, 'aColor');

    this.uViewProj = gl.getUniformLocation(prog, 'uViewProj')!;
    this.uModel = gl.getUniformLocation(prog, 'uModel')!;
    this.uCamPos = gl.getUniformLocation(prog, 'uCamPos')!;
    this.uFogColor = gl.getUniformLocation(prog, 'uFogColor')!;
    this.uEmissive = gl.getUniformLocation(prog, 'uEmissive')!;
    this.uTex = gl.getUniformLocation(prog, 'uTex')!;

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);

    this.atlas = createTextureAtlas(gl);
    this.mapView = createMapView(gl, mapData);
    this.playerView = createPlayerView(gl);

    gl.uniform1i(this.uTex, 0);
    gl.uniform3f(this.uFogColor, 0.94, 0.85, 0.69);

    document.addEventListener('pointerlockchange', () => {
      const locked = document.pointerLockElement === this.canvas;
      this.updateLockBadge(locked);
      callbacks.onPointerLockChange?.(locked);
    });

    this.resize();
  }

  private updateLockBadge(locked: boolean): void {
    if (!this.hintEl) return;
    this.hintEl.dataset.locked = locked ? 'true' : 'false';
    const label = this.hintEl.querySelector('.cam-status');
    if (label) {
      label.textContent = locked ? 'Mouse 360° · Esc unlock' : 'Click to hide cursor & look 360°';
    }
  }

  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const cssW = Math.max(320, rect.width || window.innerWidth);
    const cssH = Math.max(180, rect.height || window.innerHeight);
    // Slightly crisper retro resolution so upgraded 64x64 bricks & roof tiles shine
    const targetH = 360;
    const aspect = cssW / cssH;
    const targetW = Math.max(320, Math.round(targetH * aspect));

    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  resetPlayerEffects(): void {
    this.playerView.resetEffects();
  }

  private drawMeshes(meshes: GpuMesh[], model: Mat4, emissive: number): void {
    const gl = this.gl;
    gl.uniformMatrix4fv(this.uModel, false, model);
    gl.uniform1f(this.uEmissive, emissive);

    const stride = FLOATS_PER_VERT * 4;
    for (const m of meshes) {
      gl.bindTexture(gl.TEXTURE_2D, this.atlas[m.tex]);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.buffer);
      gl.enableVertexAttribArray(this.aPos);
      gl.vertexAttribPointer(this.aPos, 3, gl.FLOAT, false, stride, 0);
      gl.enableVertexAttribArray(this.aNormal);
      gl.vertexAttribPointer(this.aNormal, 3, gl.FLOAT, false, stride, 12);
      gl.enableVertexAttribArray(this.aUv);
      gl.vertexAttribPointer(this.aUv, 2, gl.FLOAT, false, stride, 24);
      gl.enableVertexAttribArray(this.aColor);
      gl.vertexAttribPointer(this.aColor, 3, gl.FLOAT, false, stride, 32);
      gl.drawArrays(gl.TRIANGLES, 0, m.vertexCount);
    }
  }

  render(frame: RenderFrame): void {
    const gl = this.gl;
    const { player, camera, dt } = frame;

    // 360° GTA spherical orbit camera using collision-safe spring-arm distance
    const cosPitch = Math.cos(camera.pitch);
    const camOffsetX = Math.sin(camera.yaw) * cosPitch * camera.effectiveDistance;
    const camOffsetY = Math.sin(camera.pitch) * camera.effectiveDistance;
    const camOffsetZ = Math.cos(camera.yaw) * cosPitch * camera.effectiveDistance;

    const targetX = player.x;
    const targetY = player.y + camera.targetY;
    const targetZ = player.z;

    const camX = targetX + camOffsetX;
    // Never let camera sink beneath the asphalt
    const camY = Math.max(0.85, targetY + camOffsetY);
    const camZ = targetZ + camOffsetZ;

    const aspect = this.canvas.width / this.canvas.height;
    const proj = mat4Perspective((48 * Math.PI) / 180, aspect, 0.4, 180);
    const view = mat4LookAt(camX, camY, camZ, targetX, targetY, targetZ);
    const viewProj = mat4Multiply(proj, view);

    gl.clearColor(0.94, 0.85, 0.69, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.useProgram(this.program);
    gl.uniformMatrix4fv(this.uViewProj, false, viewProj);
    gl.uniform3f(this.uCamPos, camX, camY, camZ);

    // 1. Plain 3D city map
    const ident = mat4Identity();
    this.drawMeshes(this.mapView.staticMeshes, ident, 0.0);
    this.drawMeshes(this.mapView.emissiveMeshes, ident, 0.82);

    // 2. Player scooter + courier
    this.playerView.draw(player, dt, (meshes, model, emissive) => {
      this.drawMeshes(meshes, model, emissive);
    });
  }
}
