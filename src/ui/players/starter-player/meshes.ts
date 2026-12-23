import type { PlayerState } from './types';
import {
  MeshBuilder,
  mat4Identity,
  mat4Multiply,
  mat4RotateX,
  mat4RotateY,
  mat4RotateZ,
  mat4Translate,
  type GpuMesh,
  type Mat4,
} from '../../maps/starter-map/gl';

interface PuffParticle {
  x: number;
  y: number;
  z: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

export interface PlayerView {
  draw(
    player: PlayerState,
    dt: number,
    drawFn: (meshes: GpuMesh[], model: Mat4, emissive: number) => void
  ): void;
  resetEffects(): void;
}

/**
 * Builds and renders ONLY the delivery player:
 * vintage cream Vespa scooter, rear strapped cardboard delivery box,
 * helmeted courier in brown jacket/satchel/cuffed blue jeans, shadow & exhaust puffs.
 */
export function createPlayerView(gl: WebGLRenderingContext): PlayerView {
  const body = new MeshBuilder();
  const em = new MeshBuilder();
  const fork = new MeshBuilder();
  const forkEm = new MeshBuilder();
  const wheel = new MeshBuilder();
  const shadow = new MeshBuilder();
  const puff = new MeshBuilder();

  const cream = '#f1dbb4';
  const creamShade = '#d9bc8a';
  const seatDark = '#3a3b42';
  const chrome = '#cdd0d4';
  const jacket = '#8f5b38';
  const jacketLight = '#a86e46';
  const satchel = '#613b21';
  const jeans = '#3b4e66';
  const shoeBrown = '#78482c';
  const helmet = '#d5b786';
  const skin = '#ebb78c';

  // Floorboard step-through
  body.addBox('white', 0, 0.34, 0.02, 0.72, 0.12, 1.05, creamShade);
  body.addBox('white', 0, 0.41, 0.04, 0.58, 0.04, 0.88, '#413e3b');

  // Rounded cream rear cowl + side vents
  body.addBox('white', 0, 0.66, 0.58, 0.78, 0.56, 0.88, cream);
  body.addBox('white', -0.42, 0.62, 0.64, 0.16, 0.44, 0.78, creamShade);
  body.addBox('white', 0.42, 0.62, 0.64, 0.16, 0.44, 0.78, creamShade);
  body.addBox('white', -0.51, 0.66, 0.64, 0.03, 0.05, 0.46, '#b59465');
  body.addBox('white', 0.51, 0.66, 0.64, 0.03, 0.05, 0.46, '#b59465');

  // Rear fender, plate & glowing ruby taillight
  body.addBox('white', 0, 0.78, 1.02, 0.46, 0.22, 0.28, cream);
  body.addBox('white', 0, 0.54, 1.12, 0.42, 0.28, 0.14, creamShade);
  body.addBox('white', 0, 0.5, 1.2, 0.24, 0.16, 0.04, '#eddcc2');
  em.addBox('white', 0, 0.78, 1.16, 0.22, 0.13, 0.08, '#e34b3b');

  // Front cream apron / leg shield
  body.addBox('white', 0, 0.86, -0.56, 0.74, 0.92, 0.22, cream);
  body.addBox('white', 0, 0.78, -0.68, 0.34, 0.64, 0.1, creamShade);
  body.addBox('white', 0, 0.52, -0.73, 0.16, 0.18, 0.06, '#b89668');

  // Cushioned dark seat
  body.addBox('white', 0, 1.01, 0.38, 0.54, 0.16, 0.86, seatDark);
  body.addBox('white', 0, 1.1, 0.38, 0.48, 0.08, 0.78, '#4a4c54');

  // Rear luggage rack & strapped cardboard delivery box
  body.addBox('white', 0, 0.98, 1.04, 0.64, 0.06, 0.58, chrome);
  body.addBox('boxSide', 0, 1.32, 1.06, 0.78, 0.64, 0.72, '#ffffff');
  body.addBox('white', 0, 1.66, 1.06, 0.84, 0.1, 0.78, '#dfc090');
  body.addBox('white', -0.22, 1.715, 1.06, 0.08, 0.04, 0.8, '#362c25');
  body.addBox('white', 0.22, 1.715, 1.06, 0.08, 0.04, 0.8, '#362c25');

  // Rider legs (cuffed blue jeans + brown sneakers)
  for (const sx of [-1, 1]) {
    const xLeg = sx * 0.25;
    body.addBox('white', xLeg, 1.02, 0.06, 0.22, 0.22, 0.44, jeans);
    body.addBox('white', xLeg, 0.72, -0.14, 0.2, 0.46, 0.22, jeans);
    body.addBox('white', xLeg, 0.52, -0.14, 0.22, 0.08, 0.24, '#7d92ad');
    body.addBox('white', xLeg, 0.44, -0.22, 0.21, 0.1, 0.34, shoeBrown);
    body.addBox('white', xLeg, 0.4, -0.22, 0.22, 0.04, 0.36, '#efe6d6');
  }

  // Brown bomber jacket torso + crossbody satchel
  body.addBox('white', 0, 1.44, 0.22, 0.56, 0.66, 0.36, jacket);
  body.addBox('white', 0, 1.78, 0.22, 0.42, 0.1, 0.32, jacketLight);
  body.addBox('white', -0.06, 1.44, 0.41, 0.1, 0.64, 0.06, satchel);
  body.addBox('white', 0.34, 1.24, 0.32, 0.18, 0.34, 0.38, satchel);
  body.addBox('white', 0.44, 1.28, 0.32, 0.04, 0.16, 0.2, '#82512f');

  // Arms gripping handlebars
  for (const sx of [-1, 1]) {
    body.addBox('white', sx * 0.34, 1.56, 0.04, 0.18, 0.18, 0.5, jacketLight);
    body.addBox('white', sx * 0.36, 1.48, -0.26, 0.16, 0.16, 0.24, jacket);
    body.addBox('white', sx * 0.38, 1.46, -0.42, 0.13, 0.13, 0.13, skin);
  }

  // Head + retro tan open-face helmet with dark visor band
  body.addBox('white', 0, 1.98, 0.16, 0.38, 0.36, 0.38, skin);
  body.addBox('white', 0, 2.13, 0.18, 0.48, 0.34, 0.5, helmet);
  body.addBox('white', 0, 2.31, 0.19, 0.36, 0.1, 0.38, '#e3caa0');
  body.addBox('white', -0.22, 1.98, 0.24, 0.1, 0.24, 0.28, helmet);
  body.addBox('white', 0.22, 1.98, 0.24, 0.1, 0.24, 0.28, helmet);
  body.addBox('white', 0, 1.98, 0.38, 0.44, 0.26, 0.12, '#bfa072');
  body.addBox('white', 0, 2.09, -0.08, 0.42, 0.08, 0.06, '#362e29');

  // Steering fork + handlebars + mirrors + warm glowing headlight
  fork.addBox('white', 0, 1.02, -0.02, 0.16, 0.88, 0.16, chrome);
  fork.addBox('white', 0, 0.68, -0.18, 0.36, 0.18, 0.62, cream);
  fork.addBox('white', 0, 0.54, -0.44, 0.32, 0.26, 0.18, creamShade);
  fork.addBox('white', 0, 1.48, -0.02, 0.42, 0.24, 0.28, cream);
  forkEm.addBox('white', 0, 1.48, -0.17, 0.26, 0.2, 0.06, '#ffea9a');
  fork.addBox('white', -0.38, 1.47, 0.06, 0.44, 0.09, 0.09, '#33312f');
  fork.addBox('white', 0.38, 1.47, 0.06, 0.44, 0.09, 0.09, '#33312f');
  fork.addBox('white', -0.34, 1.66, 0.02, 0.05, 0.32, 0.05, chrome);
  fork.addBox('white', 0.34, 1.66, 0.02, 0.05, 0.32, 0.05, chrome);
  fork.addBox('white', -0.4, 1.82, 0.02, 0.18, 0.14, 0.06, '#e0e6eb');
  fork.addBox('white', 0.4, 1.82, 0.02, 0.18, 0.14, 0.06, '#e0e6eb');

  // Shared spinning wheel + contact shadow + puff cube
  wheel.addWheel(0, 0, 0, 0.32, 0.22, '#2d2f36', '#e0c69c');
  shadow.addTopPlane('white', 0, 0.035, 0.14, 1.25, 2.35, '#2b241f', 1, 1);
  puff.addBox('white', 0, 0, 0, 1, 1, 1, '#f4ead8');

  const bodyMeshes = body.build(gl);
  const emMeshes = em.build(gl);
  const forkMeshes = fork.build(gl);
  const forkEmMeshes = forkEm.build(gl);
  const wheelMeshes = wheel.build(gl);
  const shadowMeshes = shadow.build(gl);
  const puffMeshes = puff.build(gl);

  let puffs: PuffParticle[] = [];
  let puffCooldown = 0;

  return {
    resetEffects() {
      puffs = [];
      puffCooldown = 0;
    },

    draw(player, dt, drawFn) {
      puffCooldown -= dt;
      if (Math.abs(player.speed) > 1.2 && puffCooldown <= 0) {
        puffCooldown = Math.max(0.08, 0.22 - Math.abs(player.speed) * 0.008);
        const backX = Math.sin(player.heading);
        const backZ = Math.cos(player.heading);
        const rightX = Math.cos(player.heading);
        const rightZ = -Math.sin(player.heading);
        puffs.push({
          x: player.x + backX * 1.18 + rightX * 0.28 + (Math.random() - 0.5) * 0.14,
          y: player.y + 0.28 + Math.random() * 0.08,
          z: player.z + backZ * 1.18 + rightZ * 0.28 + (Math.random() - 0.5) * 0.14,
          vy: 0.55 + Math.random() * 0.35,
          life: 0.45,
          maxLife: 0.45,
          size: 0.18 + Math.random() * 0.1,
        });
      }
      for (let i = puffs.length - 1; i >= 0; i--) {
        const p = puffs[i];
        p.life -= dt;
        p.y += p.vy * dt;
        if (p.life <= 0) puffs.splice(i, 1);
      }

      // Grounded shadow follows player's actual ground height
      const shadowMat = mat4Multiply(
        mat4Translate(player.x, player.y, player.z),
        mat4RotateY(player.heading)
      );
      drawFn(shadowMeshes, shadowMat, 0.0);

      // Scooter body + rider with idle bob, bump hop, lean, and pitch
      const bumpHop = player.bumpTimer > 0 ? Math.sin((player.bumpTimer / 0.24) * Math.PI) * 0.2 : 0;
      const idleBob = Math.sin(player.time * 9.5) * (Math.abs(player.speed) > 0.4 ? 0.015 : 0.025);

      let scooterMat = mat4Multiply(
        mat4Translate(player.x, player.y + bumpHop + idleBob, player.z),
        mat4RotateY(player.heading)
      );
      scooterMat = mat4Multiply(scooterMat, mat4RotateZ(player.leanAngle));
      scooterMat = mat4Multiply(scooterMat, mat4RotateX(player.pitchAngle));

      drawFn(bodyMeshes, scooterMat, 0.0);
      drawFn(emMeshes, scooterMat, 0.9);

      // Rear wheel
      const rearWheelMat = mat4Multiply(
        mat4Multiply(scooterMat, mat4Translate(0, 0.32, 0.82)),
        mat4RotateX(player.wheelSpin)
      );
      drawFn(wheelMeshes, rearWheelMat, 0.0);

      // Turning front fork + wheel
      const forkMat = mat4Multiply(
        mat4Multiply(scooterMat, mat4Translate(0, 0, -0.58)),
        mat4RotateY(player.steerAngle)
      );
      drawFn(forkMeshes, forkMat, 0.0);
      drawFn(forkEmMeshes, forkMat, 0.92);

      const frontWheelMat = mat4Multiply(
        mat4Multiply(forkMat, mat4Translate(0, 0.32, -0.14)),
        mat4RotateX(player.wheelSpin)
      );
      drawFn(wheelMeshes, frontWheelMat, 0.0);

      // Exhaust puffs
      for (const p of puffs) {
        const s = p.size * (p.life / p.maxLife);
        const pm = mat4Identity();
        pm[0] = s;
        pm[5] = s;
        pm[10] = s;
        pm[12] = p.x;
        pm[13] = p.y;
        pm[14] = p.z;
        drawFn(puffMeshes, pm, 0.35);
      }
    },
  };
}
