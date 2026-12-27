import type { GameState, LevelData, Vec2 } from './types';
import { missionObjective, missionTargets } from './mission';

type Box = Vec2 & { w: number; d: number };
const box = (b: Box, fill: string) =>
  `<rect x="${b.x-b.w/2}" y="${b.z-b.d/2}" width="${b.w}" height="${b.d}" fill="${fill}"/>`;

/** Draw in world coordinates. Rotate narrow levels and the player's bearing together. */
export function fieldMap(level: LevelData, state: GameState): string {
  const task = missionObjective(level, state);
  const { minX, minZ, maxX, maxZ } = level.bounds;
  const w = maxX - minX, h = maxZ - minZ;
  const horizontal = h > w * 1.65;
  const extent = Math.max(w, h);
  const r = Math.max(1, extent * .018);
  const pad = 3 * r;
  const view = horizontal ? [-maxZ, minX, h, w] : [minX, minZ, w, h];
  const p = state.player;
  const markers = missionTargets(level, state, task.goal).map(target =>
    `<path class="map-target" transform="translate(${target.x} ${target.z}) scale(${r})" fill="#ffbf59" stroke="#291605" stroke-width=".28" d="M0 -1.35 1.35 0 0 1.35 -1.35 0Z"/>`
  );
  return `<svg role="img" aria-label="Floor plan with player direction and current objectives"
    viewBox="${view[0]-pad} ${view[1]-pad} ${view[2]+2*pad} ${view[3]+2*pad}">
    <g transform="rotate(${horizontal ? 90 : 0})">
      <rect x="${minX}" y="${minZ}" width="${w}" height="${h}" fill="#17312c" stroke="#78907a" stroke-width=".22"/>
      ${level.hazards.map(b => box(b, '#806036')).join('')}
      ${level.walls.filter(b => (b.y ?? 0) < 1.8).map(b => box(b, b.h < 1.6 ? '#4b655b' : '#9aaf96')).join('')}
      ${state.doors.filter(d => d.open < .9).map(d => box(d, d.secret && !state.discoveredSecrets.includes(d.id) ? '#9aaf96' : '#fb8467')).join('')}
      ${markers.join('')}
      <g transform="translate(${p.x} ${p.z}) rotate(${-p.yaw*180/Math.PI}) scale(${r})">
        <circle r="2" fill="#092023" stroke="#83eae0" stroke-width=".22"/>
        <path fill="#83eae0" d="M0 -1.7 1.2 1.2 0 .65 -1.2 1.2Z"/>
      </g>
    </g>
  </svg>`;
}
