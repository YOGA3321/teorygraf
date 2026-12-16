/**
 * Knight's Tour Graph Traversal Solver
 * EF234304 - Teori Graph (Tugas Praktikum 2)
 *
 * Memodelkan papan catur N x N sebagai Knight's Graph G = (V, E):
 * - Open Tour  : Hamiltonian Path (mengunjungi seluruh V tepat 1x)
 * - Closed Tour: Hamiltonian Cycle (Hamiltonian Path + sisi kembali ke simpul awal)
 *
 * Menggunakan Warnsdorff's Rule + Tie-breaker jarak pusat + Backtracking & Pruning.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.KnightSolver = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const KNIGHT_MOVES = [
    [-2, -1],
    [-2, 1],
    [-1, -2],
    [-1, 2],
    [1, -2],
    [1, 2],
    [2, -1],
    [2, 1],
  ];

  function inBounds(r, c, size) {
    return r >= 0 && r < size && c >= 0 && c < size;
  }

  function isKnightMove(r1, c1, r2, c2) {
    const dr = Math.abs(r1 - r2);
    const dc = Math.abs(c1 - c2);
    return (dr === 1 && dc === 2) || (dr === 2 && dc === 1);
  }

  function toAlgebraic(r, c, size) {
    const file = String.fromCharCode(97 + c); // a, b, c...
    const rank = size - r; // 8, 7, ... 1
    return `${file}${rank}`;
  }

  function fromAlgebraic(coord, size) {
    const clean = String(coord || '').trim().toLowerCase();
    const match = clean.match(/^([a-z])(\d+)$/);
    if (!match) return null;
    const c = match[1].charCodeAt(0) - 97;
    const rank = parseInt(match[2], 10);
    const r = size - rank;
    if (!inBounds(r, c, size)) return null;
    return { r, c };
  }

  /**
   * Menghitung statistik graf G = (V, E) dari papan ukuran N x N.
   */
  function getGraphStats(size) {
    const vertices = size * size;
    let degreeSum = 0;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        for (const [dr, dc] of KNIGHT_MOVES) {
          if (inBounds(r + dr, c + dc, size)) {
            degreeSum++;
          }
        }
      }
    }
    return {
      vertices,
      edges: degreeSum / 2,
    };
  }

  /**
   * Mengecek syarat teoretis keberadaan tour pada papan N x N dari posisi awal.
   */
  function checkTheoreticalFeasibility(size, mode, startR, startC) {
    if (size < 1) {
      return { feasible: false, reason: 'Ukuran papan harus minimal 1×1.' };
    }
    if (mode === 'open') {
      if (size === 2 || size === 3 || size === 4) {
        return {
          feasible: false,
          reason: `Pada papan ${size}×${size}, tidak terdapat Open Knight's Tour (Hamiltonian Path).`,
        };
      }
      if (
        size > 1 &&
        size % 2 === 1 &&
        typeof startR === 'number' &&
        typeof startC === 'number' &&
        (startR + startC) % 2 === 1
      ) {
        return {
          feasible: false,
          reason: `Pada papan ganjil ${size}×${size} (${size * size} kotak), kotak mayoritas berjumlah ${Math.ceil((size * size) / 2)} dan minoritas ${Math.floor((size * size) / 2)}. Karena graf kuda bersifat bipartit, Open Tour tidak mungkin dimulai dari kotak minoritas (${toAlgebraic(startR, startC, size)}).`,
        };
      }
      return { feasible: true, reason: '' };
    }
    // Closed Tour (Hamiltonian Cycle):
    // Pada papan M x N dengan M*N ganjil, graf kuda adalah graf bipartit dengan jumlah simpul hitam != putih,
    // sehingga tidak mungkin memiliki Hamiltonian Cycle.
    if ((size * size) % 2 === 1) {
      return {
        feasible: false,
        reason: `Papan ${size}×${size} memiliki jumlah kotak ganjil (${size * size}). Karena Knight's Graph bersifat bipartit, Closed Tour (Hamiltonian Cycle) tidak mungkin terbentuk.`,
      };
    }
    if (size < 6) {
      return {
        feasible: false,
        reason: `Papan ${size}×${size} terlalu kecil untuk membentuk Closed Knight's Tour (minimal 6×6 untuk papan persegi).`,
      };
    }
    return { feasible: true, reason: '' };
  }

  /**
   * Memvalidasi hasil path apakah memenuhi definisi Open/Closed Knight's Tour.
   */
  function validateTour(path, size, mode) {
    const total = size * size;
    if (!Array.isArray(path) || path.length !== total) {
      return {
        valid: false,
        error: `Panjang rute ${path ? path.length : 0}, seharusnya ${total}.`,
      };
    }
    const seen = new Set();
    for (let i = 0; i < path.length; i++) {
      const { r, c } = path[i];
      if (!inBounds(r, c, size)) {
        return { valid: false, error: `Langkah ${i + 1} di luar papan: (${r}, ${c}).` };
      }
      const key = `${r},${c}`;
      if (seen.has(key)) {
        return { valid: false, error: `Kotak (${r}, ${c}) dikunjungi lebih dari satu kali.` };
      }
      seen.add(key);
      if (i > 0) {
        const prev = path[i - 1];
        if (!isKnightMove(prev.r, prev.c, r, c)) {
          return {
            valid: false,
            error: `Langkah ${i} -> ${i + 1} bukan gerakan kuda yang sah.`,
          };
        }
      }
    }
    if (mode === 'closed') {
      const first = path[0];
      const last = path[path.length - 1];
      if (!isKnightMove(last.r, last.c, first.r, first.c)) {
        return {
          valid: false,
          error: 'Kotak terakhir tidak dapat menyerang kotak awal (bukan Closed Tour).',
        };
      }
    }
    return { valid: true, error: null };
  }

  /**
   * Menyelesaikan Knight's Tour dari (startR, startC) dengan mode 'open' atau 'closed'.
   * Mengembalikan rute lengkap beserta trace langkah Warnsdorff untuk penjelasan logika.
   */
  function solveKnightTour(options) {
    const size = options.size || 8;
    const startR = options.startR ?? 0;
    const startC = options.startC ?? 0;
    const mode = options.mode === 'closed' ? 'closed' : 'open';
    const maxIterationsPerStrategy = options.maxIterations || 80000;

    if (!inBounds(startR, startC, size)) {
      return {
        success: false,
        reason: 'Posisi awal di luar batas papan.',
        path: [],
        stepsTrace: [],
        stats: { timeMs: 0, iterations: 0, backtracks: 0 },
      };
    }

    const feasibility = checkTheoreticalFeasibility(size, mode, startR, startC);
    if (!feasibility.feasible) {
      return {
        success: false,
        reason: feasibility.reason,
        path: [],
        stepsTrace: [],
        stats: { timeMs: 0, iterations: 0, backtracks: 0 },
      };
    }

    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const total = size * size;
    const visited = Array.from({ length: size }, () => new Uint8Array(size));
    const pathR = new Int16Array(total);
    const pathC = new Int16Array(total);

    // Precompute neighbor lists for speed & clean graph representation
    const neighbors = new Array(total);
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const list = [];
        for (const [dr, dc] of KNIGHT_MOVES) {
          const nr = r + dr;
          const nc = c + dc;
          if (inBounds(nr, nc, size)) {
            list.push({ r: nr, c: nc, idx: nr * size + nc });
          }
        }
        neighbors[r * size + c] = list;
      }
    }

    const center = (size - 1) / 2;
    const distFromCenterSq = new Float64Array(total);
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        distFromCenterSq[r * size + c] = (r - center) ** 2 + (c - center) ** 2;
      }
    }

    const startIdx = startR * size + startC;
    const isStartNeighbor = new Uint8Array(total);
    for (const nb of neighbors[startIdx]) {
      isStartNeighbor[nb.idx] = 1;
    }

    function countUnvisitedNeighbors(idx) {
      let count = 0;
      const list = neighbors[idx];
      for (let i = 0; i < list.length; i++) {
        const nb = list[i];
        if (!visited[nb.r][nb.c]) count++;
      }
      return count;
    }

    function sumSecondOrderDegree(idx) {
      let sum = 0;
      const list = neighbors[idx];
      for (let i = 0; i < list.length; i++) {
        const nb = list[i];
        if (!visited[nb.r][nb.c]) {
          sum += countUnvisitedNeighbors(nb.idx);
        }
      }
      return sum;
    }

    let totalIterations = 0;
    let totalBacktracks = 0;
    let found = false;
    let strategyUsed = '';

    // 3 strategi tie-breaker agar konvergen cepat di semua konfigurasi papan
    const strategies = ['edge-first', 'pohl-lookahead', 'center-first'];

    for (let sIdx = 0; sIdx < strategies.length && !found; sIdx++) {
      const strategy = strategies[sIdx];
      for (let r = 0; r < size; r++) visited[r].fill(0);
      visited[startR][startC] = 1;
      pathR[0] = startR;
      pathC[0] = startC;

      let iterations = 0;
      let backtracks = 0;
      let aborted = false;
      let remainingStartNeighbors = neighbors[startIdx].length;

      function dfs(step, r, c) {
        if (aborted) return false;
        iterations++;
        if (iterations > maxIterationsPerStrategy) {
          aborted = true;
          return false;
        }

        if (step === total - 1) {
          if (mode === 'open') return true;
          return isStartNeighbor[r * size + c] === 1;
        }

        if (mode === 'closed' && remainingStartNeighbors === 0) {
          return false;
        }

        const currIdx = r * size + c;
        const list = neighbors[currIdx];
        const candidates = [];

        for (let i = 0; i < list.length; i++) {
          const nb = list[i];
          if (!visited[nb.r][nb.c]) {
            const deg = countUnvisitedNeighbors(nb.idx);
            if (deg === 0 && step + 1 < total - 1) {
              continue;
            }
            if (mode === 'closed' && step + 1 === total - 1 && !isStartNeighbor[nb.idx]) {
              continue;
            }
            candidates.push({
              r: nb.r,
              c: nb.c,
              idx: nb.idx,
              deg,
              tie:
                strategy === 'pohl-lookahead'
                  ? sumSecondOrderDegree(nb.idx)
                  : distFromCenterSq[nb.idx],
            });
          }
        }

        if (candidates.length === 0) return false;

        candidates.sort((a, b) => {
          if (a.deg !== b.deg) return a.deg - b.deg;
          if (strategy === 'edge-first') return b.tie - a.tie;
          return a.tie - b.tie;
        });

        for (let i = 0; i < candidates.length; i++) {
          const cand = candidates[i];
          visited[cand.r][cand.c] = 1;
          pathR[step + 1] = cand.r;
          pathC[step + 1] = cand.c;
          if (isStartNeighbor[cand.idx]) remainingStartNeighbors--;

          if (dfs(step + 1, cand.r, cand.c)) {
            return true;
          }

          if (isStartNeighbor[cand.idx]) remainingStartNeighbors++;
          visited[cand.r][cand.c] = 0;
          backtracks++;
          if (aborted) return false;
        }

        return false;
      }

      found = dfs(0, startR, startC);
      if (found) strategyUsed = strategy;
      totalIterations += iterations;
      totalBacktracks += backtracks;
    }

    const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const timeMs = Math.max(0, +(t1 - t0).toFixed(3));

    if (!found) {
      return {
        success: false,
        reason: 'Tidak ditemukan rute yang memenuhi syarat dalam batas iterasi.',
        path: [],
        stepsTrace: [],
        stats: { timeMs, iterations: totalIterations, backtracks: totalBacktracks },
      };
    }

    // Bangun path dan trace edukatif (replay pilihan Warnsdorff untuk setiap langkah)
    const path = [];
    for (let i = 0; i < total; i++) {
      path.push({
        step: i + 1,
        r: pathR[i],
        c: pathC[i],
        notation: toAlgebraic(pathR[i], pathC[i], size),
      });
    }

    const stepsTrace = buildEducationalTrace(path, size, neighbors);
    const validation = validateTour(path, size, mode);

    return {
      success: validation.valid,
      reason: validation.error || '',
      path,
      stepsTrace,
      graphStats: getGraphStats(size),
      stats: {
        timeMs,
        iterations: totalIterations,
        backtracks: totalBacktracks,
        strategy: strategyUsed,
      },
    };
  }

  /**
   * Membangun trace langkah-per-langkah (kandidat & onward degree pada momen keputusan tersebut)
   * untuk divisualisasikan di UI agar pengguna bisa melihat langsung cara kerja Warnsdorff's Rule.
   */
  function buildEducationalTrace(path, size, neighbors) {
    const simVisited = Array.from({ length: size }, () => new Uint8Array(size));
    const trace = [];

    for (let step = 0; step < path.length; step++) {
      const curr = path[step];
      simVisited[curr.r][curr.c] = 1;

      const currIdx = curr.r * size + curr.c;
      const nextStep = step + 1 < path.length ? path[step + 1] : null;
      const candidates = [];

      if (nextStep) {
        for (const nb of neighbors[currIdx]) {
          if (!simVisited[nb.r][nb.c]) {
            let deg = 0;
            for (const nb2 of neighbors[nb.idx]) {
              if (!simVisited[nb2.r][nb2.c]) deg++;
            }
            candidates.push({
              r: nb.r,
              c: nb.c,
              notation: toAlgebraic(nb.r, nb.c, size),
              degree: deg,
              chosen: nb.r === nextStep.r && nb.c === nextStep.c,
            });
          }
        }
        candidates.sort((a, b) => a.degree - b.degree);
      }

      trace.push({
        step: step + 1,
        current: curr,
        next: nextStep,
        candidates,
      });
    }
    return trace;
  }

  /**
   * Mengembalikan semua langkah kuda yang legal dan belum dikunjungi dari (r, c)
   * untuk mode latihan/eksplorasi manual.
   */
  function getLegalMoves(r, c, size, visitedSet) {
    const moves = [];
    for (const [dr, dc] of KNIGHT_MOVES) {
      const nr = r + dr;
      const nc = c + dc;
      if (inBounds(nr, nc, size) && !visitedSet.has(`${nr},${nc}`)) {
        // Hitung Warnsdorff degree sebagai info hint
        let deg = 0;
        for (const [dr2, dc2] of KNIGHT_MOVES) {
          const nnr = nr + dr2;
          const nnc = nc + dc2;
          if (
            inBounds(nnr, nnc, size) &&
            !(nnr === r && nnc === c) &&
            !visitedSet.has(`${nnr},${nnc}`)
          ) {
            deg++;
          }
        }
        moves.push({
          r: nr,
          c: nc,
          notation: toAlgebraic(nr, nc, size),
          degree: deg,
        });
      }
    }
    moves.sort((a, b) => a.degree - b.degree);
    return moves;
  }

  return {
    KNIGHT_MOVES,
    inBounds,
    isKnightMove,
    toAlgebraic,
    fromAlgebraic,
    getGraphStats,
    checkTheoreticalFeasibility,
    validateTour,
    solveKnightTour,
    getLegalMoves,
  };
});
