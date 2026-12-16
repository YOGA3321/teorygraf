(function (root) {
  'use strict';

  function nowMs() {
    if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
      return performance.now();
    }
    return Date.now();
  }

  /**
   * Mem-parsing string input urutan bilangan (dipisahkan koma, spasi, titik koma, atau baris baru).
   * Mendukung bilangan bulat, negatif, dan desimal.
   */
  function parseSequence(rawText) {
    if (rawText === null || rawText === undefined) {
      return { values: [], invalidTokens: [] };
    }
    const text = String(rawText).trim();
    if (!text) {
      return { values: [], invalidTokens: [] };
    }

    const tokens = text
      .split(/[\s,;]+/)
      .map(function (t) { return t.trim(); })
      .filter(function (t) { return t.length > 0; });

    const values = [];
    const invalidTokens = [];
    const numberPattern = /^[+-]?(\d+(\.\d+)?|\.\d+)$/;

    for (let i = 0; i < tokens.length; i += 1) {
      const token = tokens[i];
      if (!numberPattern.test(token)) {
        invalidTokens.push(token);
        continue;
      }
      const num = Number(token);
      if (!Number.isFinite(num)) {
        invalidTokens.push(token);
        continue;
      }
      values.push(num);
    }

    return { values: values, invalidTokens: invalidTokens };
  }

  function canExtend(prevVal, nextVal, strict) {
    return strict ? nextVal > prevVal : nextVal >= prevVal;
  }

  /**
   * Menghitung properti matematis LMIS secara eksak dalam O(n^2) dengan DP mundur
   * sebelum ekspansi node tree, agar ukuran full tree terukur dan tidak membuat browser hang.
   */
  function analyzeLmisMath(values, strict) {
    const n = values.length;
    if (n === 0) {
      return {
        n: 0,
        maxLength: 0,
        longestFrom: [],
        subtreeCountFrom: [],
        waysFrom: [],
        totalSubsequences: 0,
        totalFullTreeNodes: 1,
        totalLmisCount: 0
      };
    }

    const longestFrom = new Array(n).fill(1);
    const subtreeCountFrom = new Array(n).fill(1);
    const waysFrom = new Array(n).fill(1);

    for (let i = n - 1; i >= 0; i -= 1) {
      let bestChildLen = 0;
      let totalSubtree = 1;

      for (let j = i + 1; j < n; j += 1) {
        if (canExtend(values[i], values[j], strict)) {
          totalSubtree += subtreeCountFrom[j];
          if (longestFrom[j] > bestChildLen) {
            bestChildLen = longestFrom[j];
          }
        }
      }

      longestFrom[i] = 1 + bestChildLen;
      subtreeCountFrom[i] = totalSubtree;

      if (bestChildLen === 0) {
        waysFrom[i] = 1;
      } else {
        let ways = 0;
        for (let j = i + 1; j < n; j += 1) {
          if (canExtend(values[i], values[j], strict) && longestFrom[j] === bestChildLen) {
            ways += waysFrom[j];
          }
        }
        waysFrom[i] = ways;
      }
    }

    let maxLength = 0;
    let totalSubsequences = 0;
    for (let i = 0; i < n; i += 1) {
      if (longestFrom[i] > maxLength) {
        maxLength = longestFrom[i];
      }
      totalSubsequences += subtreeCountFrom[i];
    }

    let totalLmisCount = 0;
    for (let i = 0; i < n; i += 1) {
      if (longestFrom[i] === maxLength) {
        totalLmisCount += waysFrom[i];
      }
    }

    return {
      n: n,
      maxLength: maxLength,
      longestFrom: longestFrom,
      subtreeCountFrom: subtreeCountFrom,
      waysFrom: waysFrom,
      totalSubsequences: totalSubsequences,
      totalFullTreeNodes: 1 + totalSubsequences,
      totalLmisCount: totalLmisCount
    };
  }

  /**
   * Membangun struktur tree LMIS sesuai Slide Hal. 3 (dengan root virtual di level 0).
   */
  function buildLmisTree(values, options) {
    const startTime = nowMs();
    const opts = Object.assign(
      {
        strict: true,
        prunedOnly: false,
        maxNodes: 800,
        dedupeByValue: false
      },
      options || {}
    );

    const n = values.length;
    const math = analyzeLmisMath(values, opts.strict);
    const maxLength = math.maxLength;

    let effectivePrunedOnly = Boolean(opts.prunedOnly);
    let autoPruned = false;
    let truncated = false;
    let notice = '';

    if (!effectivePrunedOnly && math.totalFullTreeNodes > opts.maxNodes) {
      effectivePrunedOnly = true;
      autoPruned = true;
      notice =
        'Full tree memiliki ' +
        math.totalFullTreeNodes.toLocaleString('id-ID') +
        ' simpul (melebihi batas aman ' +
        opts.maxNodes +
        ' simpul), sehingga otomatis dialihkan ke mode Pruned (Hanya Jalur LMIS Optimal).';
    }

    let nextId = 0;
    const nodes = [];
    const edges = [];

    const rootNode = {
      id: nextId++,
      value: null,
      index: -1,
      level: 0,
      parentId: null,
      children: [],
      isRoot: true,
      isOptimal: maxLength > 0,
      isLeaf: false,
      degree: 0,
      isPendant: false,
      pathValues: [],
      pathIndices: [],
      dfsOrder: 0,
      bfsOrder: 0
    };
    nodes.push(rootNode);

    function expandNode(parentNode) {
      const startIdx = parentNode.index + 1;
      for (let j = startIdx; j < n; j += 1) {
        if (!parentNode.isRoot && !canExtend(parentNode.value, values[j], opts.strict)) {
          continue;
        }

        const childLevel = parentNode.level + 1;
        const canReachMax = childLevel - 1 + math.longestFrom[j] === maxLength;
        if (effectivePrunedOnly && maxLength > 0 && !canReachMax) {
          continue;
        }

        if (nodes.length >= opts.maxNodes) {
          truncated = true;
          return;
        }

        const childNode = {
          id: nextId++,
          value: values[j],
          index: j,
          level: childLevel,
          parentId: parentNode.id,
          children: [],
          isRoot: false,
          isOptimal: maxLength > 0 && canReachMax,
          isLeaf: false,
          degree: 0,
          isPendant: false,
          pathValues: parentNode.pathValues.concat([values[j]]),
          pathIndices: parentNode.pathIndices.concat([j]),
          dfsOrder: -1,
          bfsOrder: -1
        };

        nodes.push(childNode);
        parentNode.children.push(childNode);
        edges.push({
          from: parentNode.id,
          to: childNode.id,
          isOptimal: childNode.isOptimal
        });

        expandNode(childNode);
        if (truncated) {
          return;
        }
      }
    }

    if (n > 0) {
      expandNode(rootNode);
    }

    if (truncated && !notice) {
      notice =
        'Jumlah simpul melebihi batas tampilan (' +
        opts.maxNodes +
        ' simpul). Sebagian cabang dipangkas agar visualisasi tetap responsif.';
    }

    // Hitung urutan DFS dan BFS untuk animasi step-by-step
    let dfsCounter = 0;
    function assignDfs(node) {
      node.dfsOrder = dfsCounter++;
      for (let i = 0; i < node.children.length; i += 1) {
        assignDfs(node.children[i]);
      }
    }
    assignDfs(rootNode);

    const queue = [rootNode];
    let bfsCounter = 0;
    while (queue.length > 0) {
      const current = queue.shift();
      current.bfsOrder = bfsCounter++;
      for (let i = 0; i < current.children.length; i += 1) {
        queue.push(current.children[i]);
      }
    }

    // Hitung properti graf (derajat, leaf, pendant, internal, height)
    let height = 0;
    let leafCount = 0;
    let pendantCount = 0;
    const rawLmisPaths = [];

    for (let i = 0; i < nodes.length; i += 1) {
      const node = nodes[i];
      if (node.level > height) {
        height = node.level;
      }

      const childCount = node.children.length;
      node.isLeaf = !node.isRoot && childCount === 0;
      if (node.isLeaf) {
        leafCount += 1;
      }

      // Dalam graf tak berarah: root punya derajat = jumlah anak; non-root punya derajat = 1 (parent) + jumlah anak
      node.degree = node.isRoot ? childCount : 1 + childCount;
      node.isPendant = node.degree === 1;
      if (node.isPendant) {
        pendantCount += 1;
      }

      if (!node.isRoot && node.level === maxLength && node.isOptimal) {
        rawLmisPaths.push({
          leafNodeId: node.id,
          values: node.pathValues.slice(),
          indices: node.pathIndices.slice(),
          key: node.pathValues.join(',')
        });
      }
    }

    let allLmisPaths = rawLmisPaths;
    if (opts.dedupeByValue) {
      const seen = Object.create(null);
      allLmisPaths = [];
      for (let i = 0; i < rawLmisPaths.length; i += 1) {
        const p = rawLmisPaths[i];
        if (!seen[p.key]) {
          seen[p.key] = true;
          allLmisPaths.push(p);
        }
      }
    }

    const vertexCount = nodes.length;
    const edgeCount = edges.length;
    const internalCount = vertexCount - pendantCount;

    const durationMs = Math.max(0, nowMs() - startTime);

    return {
      root: rootNode,
      nodes: nodes,
      edges: edges,
      maxLength: maxLength,
      allLmisPaths: allLmisPaths,
      rawLmisPathsCount: rawLmisPaths.length,
      properties: {
        vertexCount: vertexCount,
        edgeCount: edgeCount,
        theorem22Holds: edgeCount === vertexCount - 1,
        height: height,
        leafCount: leafCount,
        pendantCount: pendantCount,
        internalCount: internalCount,
        totalSubsequences: math.totalSubsequences,
        totalFullTreeNodes: math.totalFullTreeNodes,
        totalLmisCount: math.totalLmisCount
      },
      meta: {
        strict: opts.strict,
        requestedPrunedOnly: Boolean(opts.prunedOnly),
        effectivePrunedOnly: effectivePrunedOnly,
        autoPruned: autoPruned,
        truncated: truncated,
        dedupeByValue: Boolean(opts.dedupeByValue),
        notice: notice,
        durationMs: durationMs
      }
    };
  }

  /**
   * Solusi Dynamic Programming O(n^2) standar untuk perbandingan.
   */
  function solveDP(values, strict) {
    const startTime = nowMs();
    const n = values.length;
    if (n === 0) {
      return {
        maxLength: 0,
        dp: [],
        prev: [],
        rows: [],
        sampleSequence: [],
        sampleIndices: [],
        durationMs: Math.max(0, nowMs() - startTime)
      };
    }

    const dp = new Array(n).fill(1);
    const prev = new Array(n).fill(-1);

    for (let i = 0; i < n; i += 1) {
      for (let j = 0; j < i; j += 1) {
        if (canExtend(values[j], values[i], strict) && dp[j] + 1 > dp[i]) {
          dp[i] = dp[j] + 1;
          prev[i] = j;
        }
      }
    }

    let maxLength = 0;
    let bestEnd = 0;
    for (let i = 0; i < n; i += 1) {
      if (dp[i] > maxLength) {
        maxLength = dp[i];
        bestEnd = i;
      }
    }

    function extractPath(endIdx) {
      const valPath = [];
      const idxPath = [];
      let cur = endIdx;
      while (cur !== -1) {
        valPath.push(values[cur]);
        idxPath.push(cur);
        cur = prev[cur];
      }
      valPath.reverse();
      idxPath.reverse();
      return { valPath: valPath, idxPath: idxPath };
    }

    const rows = [];
    for (let i = 0; i < n; i += 1) {
      const path = extractPath(i);
      rows.push({
        index: i,
        value: values[i],
        dpLength: dp[i],
        prevIndex: prev[i],
        prevValue: prev[i] === -1 ? null : values[prev[i]],
        subsequence: path.valPath,
        subsequenceIndices: path.idxPath,
        isMaxEnd: dp[i] === maxLength
      });
    }

    const bestPath = extractPath(bestEnd);

    return {
      maxLength: maxLength,
      dp: dp,
      prev: prev,
      rows: rows,
      sampleSequence: bestPath.valPath,
      sampleIndices: bestPath.idxPath,
      durationMs: Math.max(0, nowMs() - startTime)
    };
  }

  /**
   * Solusi Patience Sorting + Binary Search O(n log n) untuk perbandingan efisiensi.
   */
  function solvePatience(values, strict) {
    const startTime = nowMs();
    const n = values.length;
    if (n === 0) {
      return {
        maxLength: 0,
        tails: [],
        trace: [],
        sampleSequence: [],
        sampleIndices: [],
        durationMs: Math.max(0, nowMs() - startTime)
      };
    }

    const tails = [];
    const tailIndices = [];
    const prev = new Array(n).fill(-1);
    const trace = [];

    for (let i = 0; i < n; i += 1) {
      const x = values[i];
      let lo = 0;
      let hi = tails.length;

      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        // Strict (<): lower_bound (first >= x). Non-decreasing (<=): upper_bound (first > x).
        const goRight = strict ? tails[mid] < x : tails[mid] <= x;
        if (goRight) {
          lo = mid + 1;
        } else {
          hi = mid;
        }
      }

      const action = lo === tails.length ? 'Tambah tumpukan baru' : 'Timpa ujung tumpukan #' + (lo + 1);
      tails[lo] = x;
      tailIndices[lo] = i;
      if (lo > 0) {
        prev[i] = tailIndices[lo - 1];
      }

      trace.push({
        step: i + 1,
        index: i,
        value: x,
        pileIndex: lo,
        action: action,
        tailsSnapshot: tails.slice()
      });
    }

    const sampleSequence = [];
    const sampleIndices = [];
    let cur = tailIndices[tailIndices.length - 1];
    while (cur !== -1 && cur !== undefined) {
      sampleSequence.push(values[cur]);
      sampleIndices.push(cur);
      cur = prev[cur];
    }
    sampleSequence.reverse();
    sampleIndices.reverse();

    return {
      maxLength: tails.length,
      tails: tails,
      trace: trace,
      sampleSequence: sampleSequence,
      sampleIndices: sampleIndices,
      durationMs: Math.max(0, nowMs() - startTime)
    };
  }

  /**
   * Menjalankan ketiga pendekatan (Tree, DP O(n^2), Patience O(n log n)) sekaligus
   * dan memverifikasi konsistensi hasil panjang LMIS.
   */
  function runFullAnalysis(values, options) {
    const cleanValues = Array.isArray(values) ? values.slice() : [];
    const opts = Object.assign(
      {
        strict: true,
        prunedOnly: false,
        maxNodes: 800,
        dedupeByValue: false
      },
      options || {}
    );

    const tree = buildLmisTree(cleanValues, opts);
    const dp = solveDP(cleanValues, opts.strict);
    const patience = solvePatience(cleanValues, opts.strict);

    const isConsistent =
      tree.maxLength === dp.maxLength &&
      dp.maxLength === patience.maxLength &&
      (tree.meta.truncated || tree.properties.height === tree.maxLength);

    return {
      values: cleanValues,
      strict: opts.strict,
      tree: tree,
      dp: dp,
      patience: patience,
      isConsistent: isConsistent
    };
  }

  const api = {
    parseSequence: parseSequence,
    analyzeLmisMath: analyzeLmisMath,
    buildLmisTree: buildLmisTree,
    solveDP: solveDP,
    solvePatience: solvePatience,
    runFullAnalysis: runFullAnalysis
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.LMISAlgorithms = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
