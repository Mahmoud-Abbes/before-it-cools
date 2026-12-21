export function startLoop(onTick: (dt: number) => void): () => void {
  let last = performance.now();
  let rafId = 0;

  const frame = (now: number) => {
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    onTick(dt);
    rafId = requestAnimationFrame(frame);
  };

  rafId = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(rafId);
}
