import type { InputPort, MovementInput } from '../types';

/**
 * Keyboard & Pointer Lock input adapter implementing `InputPort`.
 * Uses physical `KeyboardEvent.code` values (`KeyW`, `KeyA`, `KeyS`, `KeyD`)
 * so controls work identically on QWERTY and AZERTY keyboards (e.g. Z/Q/S/D).
 */
export function createPlayerControls(
  canvas: HTMLCanvasElement,
  onPointerLockChange?: (locked: boolean) => void
): InputPort {
  const state: MovementInput = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    mouseDeltaX: 0,
    mouseDeltaY: 0,
    recenterRequested: false,
    resetRequested: false,
  };

  const setDriveKey = (code: string, pressed: boolean): boolean => {
    switch (code) {
      case 'KeyW':
      case 'ArrowUp':
        state.forward = pressed;
        return true;
      case 'KeyS':
      case 'ArrowDown':
        state.backward = pressed;
        return true;
      case 'KeyA':
      case 'ArrowLeft':
        state.left = pressed;
        return true;
      case 'KeyD':
      case 'ArrowRight':
        state.right = pressed;
        return true;
      default:
        return false;
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.code === 'KeyR') {
      state.resetRequested = true;
      return;
    }
    if (e.code === 'KeyC') {
      state.recenterRequested = true;
      return;
    }
    if (setDriveKey(e.code, true)) {
      e.preventDefault();
    }
  };

  const onKeyUp = (e: KeyboardEvent) => {
    setDriveKey(e.code, false);
  };

  const onMouseMove = (e: MouseEvent) => {
    // Only orbit camera when cursor is hidden via Pointer Lock (GTA style)
    if (document.pointerLockElement !== canvas) return;
    state.mouseDeltaX += e.movementX;
    state.mouseDeltaY += e.movementY;
  };

  const onCanvasClick = () => {
    if (document.pointerLockElement !== canvas) {
      canvas.requestPointerLock?.();
    }
  };

  const onPointerLock = () => {
    onPointerLockChange?.(document.pointerLockElement === canvas);
  };

  const onWheel = (e: WheelEvent) => {
    // Prevent page bounce if pointer locked or focused on canvas
    e.preventDefault();
  };

  const onBlur = () => {
    state.forward = false;
    state.backward = false;
    state.left = false;
    state.right = false;
    state.mouseDeltaX = 0;
    state.mouseDeltaY = 0;
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('blur', onBlur);
  document.addEventListener('pointerlockchange', onPointerLock);
  canvas.addEventListener('click', onCanvasClick);
  canvas.addEventListener('wheel', onWheel, { passive: false });

  return {
    consumeInput(): MovementInput {
      const snapshot: MovementInput = {
        forward: state.forward,
        backward: state.backward,
        left: state.left,
        right: state.right,
        mouseDeltaX: state.mouseDeltaX,
        mouseDeltaY: state.mouseDeltaY,
        recenterRequested: state.recenterRequested,
        resetRequested: state.resetRequested,
      };
      // Clear one-shot deltas & triggers after reading
      state.mouseDeltaX = 0;
      state.mouseDeltaY = 0;
      state.recenterRequested = false;
      state.resetRequested = false;
      return snapshot;
    },

    detach(): void {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('pointerlockchange', onPointerLock);
      canvas.removeEventListener('click', onCanvasClick);
      canvas.removeEventListener('wheel', onWheel);
    },
  };
}
