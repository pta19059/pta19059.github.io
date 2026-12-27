import test from 'node:test';
import assert from 'node:assert/strict';
import { CAMPAIGN, createCampaignSimulation } from '../src/campaign';
import { fieldMap } from '../src/field-map';
import { interactionAt } from '../src/interactions';
import { missionObjective, missionTargets, threatsRemaining } from '../src/mission';
import { Simulation } from '../src/simulation';
import { EMPTY_INPUT } from '../src/types';

test('office door only prompts where pressing use actually opens it', () => {
  const sim = createCampaignSimulation(0, 'easy');
  const { state, level } = sim;
  const door = state.doors.find(d => d.id === 'office')!;
  const use = { ...EMPTY_INPUT, interact: true };
  Object.assign(state.player, { x: door.x, z: door.z + 3 });
  assert.equal(interactionAt(level, state), undefined);
  sim.update(.01, use);
  assert.equal(door.target, 0);
  state.player.z = door.z + 2.85;
  assert.deepEqual(interactionAt(level, state), { kind: 'door', door });
  sim.update(.01, use);
  assert.equal(door.target, 1);
});

test('nearest door is selected and an unpowered switch takes priority', () => {
  const { state, level } = createCampaignSimulation(0, 'normal');
  const { x, z } = state.player;
  const near = { ...state.doors[0], x, z: z - 1 };
  state.doors = [{ ...near, id: 'far', z: z - 2 }, near];
  assert.deepEqual(interactionAt(level, state), { kind: 'door', door: near });
  assert.equal(interactionAt({ ...level, switch: { x, z } }, state)?.kind, 'power');
});

test('strider prompts respect riding boundaries and allow dismount', () => {
  const { state, level } = createCampaignSimulation(0, 'normal');
  state.mount = { x: 11, z: -9 };
  Object.assign(state.player, { x: 12.1, z: -9 });
  assert.notEqual(interactionAt(level, state)?.kind, 'ride');
  state.player.x = 11;
  assert.equal(interactionAt(level, state)?.kind, 'ride');
  state.player.mounted = true;
  assert.equal(interactionAt(level, state)?.kind, 'dismount');
});

test('safehouse objectives and markers advance with each case file, switch and exit', () => {
  const sim = createCampaignSimulation(1, 'normal');
  const { state, level } = sim;
  for (const n of [2, 1]) {
    const task = missionObjective(level, state);
    assert.equal(task.goal, 'files');
    assert.equal(task.evidenceLeft, n);
    const targets = missionTargets(level, state, task.goal);
    assert.equal(targets.length, n);
    Object.assign(state.player, { x: targets[0].x, z: targets[0].z });
    sim.update(.01, EMPTY_INPUT);
  }
  assert.equal(missionObjective(level, state).goal, 'power');
  Object.assign(state.player, level.switch);
  sim.update(.01, { ...EMPTY_INPUT, interact: true });
  assert.equal(missionObjective(level, state).goal, 'exit');
  assert.deepEqual(missionTargets(level, state, 'exit'), [level.exit]);
});

test('map shows the search sector before reinforcements, then only live targets', () => {
  for (let i = 2; i < CAMPAIGN.length; i++) {
    const sim = createCampaignSimulation(i, 'easy');
    const { level, state } = sim;
    const wave = level.waves![0];
    state.player.keycard = true; state.powered = true;
    for (const enemy of state.enemies) enemy.alive = false;
    assert.equal(threatsRemaining(level, state), wave.enemies.length);
    assert.equal(missionObjective(level, state).goal, 'search');
    assert.deepEqual(missionTargets(level, state, 'search'), [wave.trigger]);
    Object.assign(state.player, wave.trigger);
    sim.update(.01, EMPTY_INPUT);
    assert.equal(missionObjective(level, state).goal, 'combat');
    assert.equal(missionTargets(level, state, 'combat').length, wave.enemies.length);
    for (const enemy of state.enemies) enemy.alive = false;
    assert.equal(missionObjective(level, state).goal, 'exit');
  }
});

test('each map has finite geometry, valid markers and no side effects on the saved state', () => {
  for (const [i, level] of CAMPAIGN.entries()) {
    const { state } = createCampaignSimulation(i, 'normal');
    const before = structuredClone(state);
    const svg = fieldMap(level, state);
    assert.doesNotMatch(svg, /NaN|undefined|Infinity/);
    assert.match(svg, /class="map-target"/);
    if (!i) assert.equal((svg.match(/class="map-target"/g) ?? []).length, 1);
    assert.deepEqual(state, before);
  }
});

test('impact feedback distinguishes a miss, damage and an elimination', () => {
  for (const [x, health, event] of [[5, 200, 'miss'], [0, 200, 'hit'], [0, 1, 'kill']] as const) {
    const sim = new Simulation({
      ...CAMPAIGN[0], spawn: { x: 0, z: 0 }, defaultLoadout: ['revolver'],
      enemies: [{ kind: 'soldier', id: 'target', x, z: -3, health }],
      walls: [], doors: [], destructibles: [], pickups: [], hazards: []
    }, 'normal');
    sim.update(.05, { ...EMPTY_INPUT, fire: true });
    const impact = sim.state.events.find(e => e.type === 'hit' || e.type === 'kill');
    assert.equal(impact?.type ?? 'miss', event);
  }
});
