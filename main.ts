// Rubik's Cube solver for make.fun's "Build the best Rubik's Cube solver" bounty.
//
// Strategy (ours, built on the kit's MIT two-phase engine, see NOTICE):
// the house baseline takes the FIRST two-phase solution of at most 22 moves
// from a single view of the cube. We instead search six views of the same
// cube — three rotation axes (the two-phase subgroup is tied to the UD axis,
// so re-aiming it at the RL and FB axes gives genuinely different searches)
// times the cube and its inverse — keep searching each view for shorter
// solutions under a fixed node budget (deterministic: nodes, never the
// clock), simplify the winner (merge neighbouring turns of one face), and
// keep the shortest verified solution. One round at a fixed node budget
// per view keeps the whole set of 10 well inside the 60-second wall.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';
import { rotateRenorm, mapMovesBack, invertCube, invertMoves, ID, ROTX, ROTXinv, ROTZ, ROTZinv } from './views.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const VIEWS = [
  [ID, ID],
  [ROTX, ROTXinv],
  [ROTZ, ROTZinv],
];

/** Merge neighbouring turns of the same face (R R2 -> R', R R' -> nothing, ...). */
function simplify(moves) {
  const a = [...moves];
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i + 1 < a.length; i++) {
      const f1 = (a[i] / 3) | 0;
      const f2 = (a[i + 1] / 3) | 0;
      if (f1 === f2) {
        const sum = ((a[i] % 3 + 1) + (a[i + 1] % 3 + 1)) % 4;
        a.splice(i, 2, ...(sum === 0 ? [] : [f1 * 3 + (sum - 1)]));
        changed = true;
        break;
      }
    }
  }
  return a;
}

/** One round over all six views with the given per-view node budget. */
function searchRound(facelets, budget, maxLength) {
  let best = null;
  for (const [R, Rinv] of VIEWS) {
    const rs = R === ID ? facelets : rotateRenorm(facelets, R);
    const rc = Cube.fromFacelets(rs);
    if (rc === null) continue;
    for (const invFlag of [false, true]) {
      const target = invFlag ? invertCube(rc) : rc;
      const { moves } = solve(target, { maxLength, nodes: budget });
      if (!moves) continue;
      let sol = invFlag ? invertMoves(moves) : moves;
      if (R !== ID) sol = mapMovesBack(sol, Rinv);
      sol = simplify(sol);
      if (!best || sol.length < best.length) {
        // Only keep solutions we have verified against the original cube.
        if (Cube.fromFacelets(facelets).apply(sol).isSolved()) best = sol;
      }
    }
  }
  return best;
}

function solveCube(facelets) {
  // One round, 4M nodes per view: measured on the practice set this finds
  // the same lengths as far longer staged searches, in ~11 s for 10 cubes.
  return searchRound(facelets, 4_000_000, 22);
}

initTables();
for (const id of readdirSync(I).sort()) {
  const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  const cube = Cube.fromFacelets(facelets);
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  const best = solveCube(facelets);
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (best ?? []).map(moveName).join(' ') + '\n');
}
