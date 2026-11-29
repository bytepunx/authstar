// Keeps `Date.now()` monotonic for the whole test process (vitest
// `setupFiles`, see vitest.config.ts), so that specs which compare ids or
// timestamps see them in wall-time order. `node-flakes` 2.1.0 threw
// `NTP clock skew detected` whenever `Date.now()` read earlier than the last
// id it made. Keep makes ids with it directly (`src/lib/ids.ts`) and through
// consequent, so a real backward step of the host's wall clock (WSL2's time
// sync does this) failed an unrelated spec at random (I-0018, whose S-0021
// instance was a keep webhook spec). 2.1.1 holds its last time instead
// (I-0033), so this guard no longer prevents a throw. Vitest's fake timers
// replace the global `Date` outright, so a spec that uses them bypasses this
// guard, as it should.

/** The process's real `Date.now`, captured before the guard is installed. */
export const realNow: () => number = Date.now.bind(Date)

/** A clock that reads `source` but never earlier than its own last reading. */
export function monotonic(source: () => number): () => number {
  let last = -Infinity
  return () => {
    const now = source()
    if (now > last) last = now
    return last
  }
}

Date.now = monotonic(realNow)
