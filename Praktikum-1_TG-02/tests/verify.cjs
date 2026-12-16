'use strict';

const assert = require('assert');
const Algo = require('../js/lmisAlgorithms.js');
const Layout = require('../js/treeLayout.js');

function checkNoOverlap(layout, label) {
  const byLevel = new Map();
  for (const item of layout.nodes) {
    if (!byLevel.has(item.level)) {
      byLevel.set(item.level, []);
    }
    byLevel.get(item.level).push(item.x);
  }
  const minDist = 2 * layout.nodeRadius + layout.siblingGap;
  for (const [level, xs] of byLevel.entries()) {
    xs.sort((a, b) => a - b);
    for (let i = 1; i < xs.length; i += 1) {
      const dist = xs[i] - xs[i - 1];
      assert.ok(
        dist >= minDist - 1e-6,
        `${label} level ${level}: overlap/jarak kurang (${dist} < ${minDist})`
      );
    }
  }
}

// 1. Uji dataset Slide Hal. 3
{
  const slide3 = [4, 1, 13, 7, 0, 2, 8, 11, 3];
  const res = Algo.runFullAnalysis(slide3, { strict: true, prunedOnly: false, maxNodes: 800 });

  assert.strictEqual(res.isConsistent, true, 'Hasil Tree, DP, dan Patience harus konsisten');
  assert.strictEqual(res.tree.maxLength, 4, 'Panjang LMIS Slide Hal. 3 harus 4');
  assert.strictEqual(res.dp.maxLength, 4);
  assert.strictEqual(res.patience.maxLength, 4);

  assert.strictEqual(res.tree.properties.vertexCount, 49, 'Jumlah vertex Slide Hal. 3 harus 49');
  assert.strictEqual(res.tree.properties.edgeCount, 48, 'Jumlah edge Slide Hal. 3 harus 48');
  assert.strictEqual(res.tree.properties.theorem22Holds, true, 'Teorema 2-2 harus terpenuhi');
  assert.strictEqual(res.tree.properties.height, 4, 'Height tree harus 4');

  const pathStrings = res.tree.allLmisPaths.map((p) => JSON.stringify(p.values));
  assert.deepStrictEqual(
    pathStrings,
    [
      JSON.stringify([4, 7, 8, 11]),
      JSON.stringify([1, 7, 8, 11]),
      JSON.stringify([1, 2, 8, 11]),
      JSON.stringify([0, 2, 8, 11])
    ],
    'Ke-4 jalur LMIS Slide Hal. 3 harus tepat'
  );

  const layout = Layout.computeTreeLayout(res.tree.root);
  checkNoOverlap(layout, 'Slide Hal. 3 Full Tree');
}

// 2. Uji edge cases: kosong & 1 elemen
{
  const emptyRes = Algo.runFullAnalysis([], { strict: true });
  assert.strictEqual(emptyRes.tree.maxLength, 0);
  assert.strictEqual(emptyRes.dp.maxLength, 0);
  assert.strictEqual(emptyRes.patience.maxLength, 0);
  assert.strictEqual(emptyRes.tree.properties.vertexCount, 1);
  assert.strictEqual(emptyRes.tree.properties.edgeCount, 0);
  assert.strictEqual(emptyRes.tree.properties.theorem22Holds, true);

  const singleRes = Algo.runFullAnalysis([5], { strict: true });
  assert.strictEqual(singleRes.tree.maxLength, 1);
  assert.strictEqual(singleRes.dp.maxLength, 1);
  assert.strictEqual(singleRes.patience.maxLength, 1);
  assert.strictEqual(singleRes.tree.properties.vertexCount, 2);
  assert.strictEqual(singleRes.tree.properties.edgeCount, 1);
  assert.strictEqual(singleRes.tree.properties.pendantCount, 2);
  assert.strictEqual(singleRes.tree.properties.leafCount, 1);
}

// 3. Uji urutan menurun
{
  const desc = [9, 7, 5, 3, 1];
  const res = Algo.runFullAnalysis(desc, { strict: true });
  assert.strictEqual(res.isConsistent, true);
  assert.strictEqual(res.tree.maxLength, 1);
  assert.strictEqual(res.tree.allLmisPaths.length, 5);
  assert.strictEqual(res.tree.properties.vertexCount, 6);
  assert.strictEqual(res.tree.properties.edgeCount, 5);
  checkNoOverlap(Layout.computeTreeLayout(res.tree.root), 'Descending');
}

// 4. Uji semua sama: strict (<) vs non-decreasing (<=) & dedupe
{
  const eq = [4, 4, 4, 4];
  const strictRes = Algo.runFullAnalysis(eq, { strict: true });
  assert.strictEqual(strictRes.isConsistent, true);
  assert.strictEqual(strictRes.tree.maxLength, 1);
  assert.strictEqual(strictRes.tree.allLmisPaths.length, 4);

  const nonDecRes = Algo.runFullAnalysis(eq, { strict: false, dedupeByValue: true });
  assert.strictEqual(nonDecRes.isConsistent, true);
  assert.strictEqual(nonDecRes.tree.maxLength, 4);
  assert.strictEqual(nonDecRes.tree.allLmisPaths.length, 1);
  assert.deepStrictEqual(nonDecRes.tree.allLmisPaths[0].values, [4, 4, 4, 4]);
}

// 5. Uji bilangan negatif & desimal
{
  const negDec = [-3, 5, -1, 0, 4, 2, 8, -2, 6.5];
  const res = Algo.runFullAnalysis(negDec, { strict: true });
  assert.strictEqual(res.isConsistent, true);
  assert.strictEqual(res.tree.maxLength, 5); // misal [-3, -1, 0, 2, 6.5] or [-3, -1, 0, 4, 8]
  checkNoOverlap(Layout.computeTreeLayout(res.tree.root), 'Negatif & Desimal');
}

// 6. Uji input besar terurut menaik [1..25] -> autoPruned aktif & aman
{
  const sorted25 = Array.from({ length: 25 }, (_, i) => i + 1);
  const res = Algo.runFullAnalysis(sorted25, { strict: true, prunedOnly: false, maxNodes: 800 });
  assert.strictEqual(res.tree.meta.autoPruned, true, 'Harus memicu autoPruned');
  assert.strictEqual(res.tree.meta.effectivePrunedOnly, true);
  assert.strictEqual(res.tree.maxLength, 25);
  assert.strictEqual(res.dp.maxLength, 25);
  assert.strictEqual(res.patience.maxLength, 25);
  assert.strictEqual(res.isConsistent, true);
  assert.strictEqual(res.tree.properties.vertexCount, 26);
  checkNoOverlap(Layout.computeTreeLayout(res.tree.root), 'Sorted 25 Auto-Pruned');
}

// 7. Uji parseSequence
{
  const parsed = Algo.parseSequence('4, 1; 13\n7  -2.5 abc 0');
  assert.deepStrictEqual(parsed.values, [4, 1, 13, 7, -2.5, 0]);
  assert.deepStrictEqual(parsed.invalidTokens, ['abc']);
}

console.log('ALL VERIFICATION TESTS PASSED!');
