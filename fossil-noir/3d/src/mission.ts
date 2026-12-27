import type { GameState, LevelData, Vec2 } from './types';

/** Include required reinforcements even before their trigger is reached. */
export function threatsRemaining(level: LevelData, state: GameState): number {
  const required = level.requiredKills;
  if (!required) {
    return state.enemies.filter(e => e.alive && (level.enemies.find(def => def.id === e.id)?.z ?? e.z) < -32).length;
  }
  let count = required.length;
  for (const e of state.enemies) {
    if (required.includes(e.id)) {
      if (!e.alive) count--;
    } else if (e.alive && !level.enemies.some(def => def.id === e.id)) count++;
  }
  return count;
}

type Goal = 'weapon' | 'card' | 'files' | 'power' | 'combat' | 'search' | 'exit';
export interface Objective { goal: Goal; text: string; remaining: number; evidenceLeft: number }

export function missionObjective(level: LevelData, state: GameState): Objective {
  const p = state.player;
  const remaining = threatsRemaining(level, state);
  const evidenceLeft = Math.max(0, (level.requiredEvidence ?? 0) - p.evidence);
  const task = (goal: Goal, text: string) => ({ goal, text, remaining, evidenceLeft });
  if (!p.owned.length) return task('weapon', 'WALK OVER THE REVOLVER');
  if (!p.keycard && level.pickups.some(item => item.kind === 'keycard')) return task('card', 'FIND THE SECURITY KEYCARD');
  if (evidenceLeft) return task('files', `RECOVER ${evidenceLeft} CASE FILE${evidenceLeft === 1 ? '' : 'S'}`);
  if (!state.powered) return task('power', level.safe ? 'POWER THE SERVICE LIFT' : 'ACTIVATE THE POWER SWITCH');
  if (remaining) {
    const wavePending = level.waves?.some(wave => !state.triggeredWaves.includes(wave.id));
    if (wavePending && !state.enemies.some(e => e.alive)) return task('search', 'SEARCH THE MARKED SECTOR');
    return task('combat', `CLEAR THE AREA · ${remaining} HOSTILE${remaining === 1 ? '' : 'S'} LEFT`);
  }
  return task('exit', `EXIT · ${level.exitLabel ?? 'EXTRACTION'}`);
}

/** Built on demand while paused. Never reveal unspawned enemy positions or secret loot. */
export function missionTargets(level: LevelData, state: GameState, goal: Goal): Vec2[] {
  switch (goal) {
    case 'weapon': return state.pickups.filter(p => !p.collected && p.kind === 'revolver');
    case 'card': return state.pickups.filter(p => !p.collected && p.kind === 'keycard');
    case 'files': return state.pickups.filter(p => !p.collected && p.kind === 'evidence');
    case 'power': return [level.switch];
    case 'exit': return [level.exit];
    case 'combat':
    case 'search': {
      const areas = (level.waves ?? []).filter(wave => !state.triggeredWaves.includes(wave.id)).map(wave => wave.trigger);
      return [...state.enemies.filter(e => e.alive && (level.requiredKills?.includes(e.id) ?? true)), ...areas];
    }
  }
}
