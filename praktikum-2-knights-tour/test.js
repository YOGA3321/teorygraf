'use strict';

const assert = require('assert');
const S = require('./solver.js');

function testExhaustiveBoard(size, mode) {
  let passed = 0;
  let expectedFeasible = 0;
  let maxTimeMs = 0;

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const feas = S.checkTheoreticalFeasibility(size, mode, r, c);
      const res = S.solveKnightTour({ size, startR: r, startC: c, mode });
      if (feas.feasible) {
        expectedFeasible++;
        assert.strictEqual(
          res.success,
          true,
          `Expected ${size}x${size} ${mode} from (${r},${c}) to succeed: ${res.reason}`
        );
        const check = S.validateTour(res.path, size, mode);
        assert.strictEqual(check.valid, true, check.error);
        assert.strictEqual(res.stepsTrace.length, size * size);
        passed++;
        if (res.stats.timeMs > maxTimeMs) maxTimeMs = res.stats.timeMs;
      } else {
        assert.strictEqual(
          res.success,
          false,
          `Expected ${size}x${size} ${mode} from (${r},${c}) to be infeasible`
        );
      }
    }
  }

  console.log(
    `[PASS] ${size}x${size} ${mode.toUpperCase()}: ${passed}/${expectedFeasible} kotak layak valid (max ${maxTimeMs} ms)`
  );
}

// 1. Uji utama Tugas Praktikum: papan 8x8 semua 64 posisi awal
testExhaustiveBoard(8, 'open');
testExhaustiveBoard(8, 'closed');

// 2. Uji ukuran papan fleksibel (5x5, 6x6, 7x7)
testExhaustiveBoard(5, 'open');
testExhaustiveBoard(5, 'closed');
testExhaustiveBoard(6, 'open');
testExhaustiveBoard(6, 'closed');
testExhaustiveBoard(7, 'open');
testExhaustiveBoard(7, 'closed');

// 3. Uji konversi koordinat aljabar catur
assert.deepStrictEqual(S.fromAlgebraic('a8', 8), { r: 0, c: 0 });
assert.deepStrictEqual(S.fromAlgebraic('e8', 8), { r: 0, c: 4 });
assert.deepStrictEqual(S.fromAlgebraic('h1', 8), { r: 7, c: 7 });
assert.strictEqual(S.toAlgebraic(0, 4, 8), 'e8');
assert.strictEqual(S.fromAlgebraic('z9', 8), null);

// 4. Uji statistik Knight's Graph 8x8: |V|=64, |E|=168
const stats8 = S.getGraphStats(8);
assert.deepStrictEqual(stats8, { vertices: 64, edges: 168 });

console.log('[PASS] Semua pengujian unit & menyeluruh berhasil.');
