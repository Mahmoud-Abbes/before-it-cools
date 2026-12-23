import { mapData } from './data';
import {
  FLOATS_PER_VERT,
  compileShader,
  mat4Identity,
  type GpuMesh,
  type Mat4,
} from './gl';
import { createMapView } from './meshes';
import { createTextureAtlas } from './textures';

export { mapData, mapEdges, mapNodes, sampleGroundHeight } from './data';
export type { MapData, MapEdge, MapNode } from './types';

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
  vec3 ambient = mix(vec3(0.46, 0.42, 0.39), vec3(0.70, 0.72, 0.76), hemi);
  vec3 sunLight = vec3(0.68, 0.62, 0.52) * ndl;
  vec3 lit = base * (ambient + sunLight);

  vec3 color = mix(lit, base * 1.15, uEmissive);

  float dist = length(vWorldPos.xz - uCamPos.xz);
  float fog = smoothstep(95.0, 215.0, dist);
  color = mix(color, uFogColor, fog);

  gl_FragColor = vec4(color, 1.0);
}
`;

export type DrawMeshesFn = (meshes: GpuMesh[], model: Mat4, emissive: number) => void;

export interface StarterMapRenderer {
  gl: WebGLRenderingContext;
  resize(): number;
  render(
    viewProj: Mat4,
    fogOrigin: { x: number; y: number; z: number },
    playerPos: { x: number; z: number },
    dt: number,
    drawExtra?: (drawMeshes: DrawMeshesFn) => void
  ): void;
}

/**
 * Sets up WebGL, builds the expanded 3D starter city + countryside map,
 * animates estate gates when the player approaches, and drifts sky clouds.
 */
export function createStarterMapRenderer(canvas: HTMLCanvasElement): StarterMapRenderer {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
  if (!gl) {
    throw new Error('WebGL is required to render the 3D map.');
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

  const atlas = createTextureAtlas(gl);
  const mapView = createMapView(gl, mapData);

  gl.uniform1i(uTex, 0);
  // Cool sky blue fog matching the clear sky
  gl.uniform3f(uFogColor, 0.55, 0.80, 0.96);

  let elapsed = 0;

  const drawMeshes: DrawMeshesFn = (meshes, model, emissive) => {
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

  const resize = (): number => {
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(320, rect.width || window.innerWidth);
    const cssH = Math.max(180, rect.height || window.innerHeight);
    const targetH = 360;
    const targetW = Math.max(320, Math.round(targetH * (cssW / cssH)));

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    return canvas.width / canvas.height;
  };

  return {
    gl,
    resize,
    render(viewProj, fogOrigin, playerPos, dt, drawExtra) {
      elapsed += dt;

      // Open rich estate gates smoothly when the motor rides near them
      for (const g of mapData.gates) {
        const dist = Math.hypot(playerPos.x - g.x, playerPos.z - g.z);
        const targetOpen = dist < 8.5 ? 1 : 0;
        g.openAmount += (targetOpen - g.openAmount) * (1 - Math.exp(-6.0 * dt));
      }

      // Cool blue sky background
      gl.clearColor(0.55, 0.80, 0.96, 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      gl.useProgram(program);
      gl.uniformMatrix4fv(uViewProj, false, viewProj);
      gl.uniform3f(uCamPos, fogOrigin.x, fogOrigin.y, fogOrigin.z);

      const ident = mat4Identity();
      drawMeshes(mapView.staticMeshes, ident, 0.0);
      drawMeshes(mapView.emissiveMeshes, ident, 0.82);

      // Draw readable shop signboards using each shop's own canvas texture
      gl.uniformMatrix4fv(uModel, false, ident);
      gl.uniform1f(uEmissive, 0.72);
      const stride = FLOATS_PER_VERT * 4;
      for (const s of mapView.signMeshes) {
        gl.bindTexture(gl.TEXTURE_2D, s.texture);
        gl.bindBuffer(gl.ARRAY_BUFFER, s.mesh.buffer);
        gl.enableVertexAttribArray(aPos);
        gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, stride, 0);
        gl.enableVertexAttribArray(aNormal);
        gl.vertexAttribPointer(aNormal, 3, gl.FLOAT, false, stride, 12);
        gl.enableVertexAttribArray(aUv);
        gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, stride, 24);
        gl.enableVertexAttribArray(aColor);
        gl.vertexAttribPointer(aColor, 3, gl.FLOAT, false, stride, 32);
        gl.drawArrays(gl.TRIANGLES, 0, s.mesh.vertexCount);
      }

      mapView.drawDynamic(mapData.gates, mapData.clouds, elapsed, drawMeshes);

      drawExtra?.(drawMeshes);
    },
  };
}
