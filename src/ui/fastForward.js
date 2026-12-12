// "Fill all" as a fast-forward: press Next on a timer until the stage is complete, so every
// step is still shown. Any manual step, a new sequence, new parameters or leaving the tab stops it.

export const FF_STEP_MS = 280;

/**
 * step(): advance one step. done(): nothing left to fill. onChange(running): update the button.
 * @returns {{ start(): void, stop(): void, running(): boolean }}
 */
export function fastForward({ step, done, onChange = () => {} }) {
  let timer = null;
  const stop = () => {
    if (timer === null) return;
    clearInterval(timer);
    timer = null;
    onChange(false);
  };
  const tick = () => {
    if (done()) return stop();
    step();
    if (done()) stop();
  };
  return {
    start() {
      if (timer !== null || done()) return;
      timer = setInterval(tick, FF_STEP_MS);
      onChange(true);
      tick();
    },
    stop,
    running: () => timer !== null,
  };
}
