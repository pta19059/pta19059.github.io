import type { Door, GameState, LevelData, Vec2 } from './types';

export type Interaction = { kind: 'dismount' | 'power' | 'ride' | 'exit' } | { kind: 'door'; door: Door };

export function inRidingArea(level: LevelData, x: number, z: number): boolean {
  const b = level.mountBounds ?? { ...level.bounds, minZ: -19.1, maxZ: 3.2 };
  return x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ;
}

/** One range and priority policy for prompts, E and the on-screen USE button. */
export function interactionAt(level: LevelData, state: GameState): Interaction | undefined {
  const p = state.player;
  const distance = (v: Vec2) => Math.hypot(p.x - v.x, p.z - v.z);
  if (p.mounted) return { kind: 'dismount' };
  const atSwitch = distance(level.switch) < 2.5;
  if (!state.powered && atSwitch) return { kind: 'power' };
  if (distance(state.mount) < 2.6 && inRidingArea(level, p.x, p.z)) return { kind: 'ride' };
  let nearest: Door | undefined, gap = 2.9;
  for (const door of state.doors) {
    const d = distance(door);
    if (d < gap) { nearest = door; gap = d; }
  }
  if (nearest) return { kind: 'door', door: nearest };
  if (distance(level.exit) < 3) return { kind: 'exit' };
  if (atSwitch) return { kind: 'power' };
}
