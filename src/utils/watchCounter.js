/**
 * Counts the seconds of a video that were really played. Jumps are not counted: at normal
 * speed the browser reports the time several times a second, so a bigger step is a seek.
 */
export function createWatchCounter() {
  let last = null;
  let watched = 0;

  return {
    tick(time, rate = 1) {
      const step = last === null ? 0 : time - last;
      if (step > 0 && step <= 2 * Math.max(1, rate)) watched += step;
      last = time;
    },
    /** Moves without counting. Null waits for the next known time. */
    jump(time) {
      last = time;
    },
    /** Whole seconds since the last report. The rest stays for the next one. */
    take() {
      const seconds = Math.floor(watched + 1e-6);
      watched = Math.max(0, watched - seconds);
      return seconds;
    },
    giveBack(seconds) {
      watched += seconds;
    },
    hasUnsent: () => watched >= 1,
  };
}
