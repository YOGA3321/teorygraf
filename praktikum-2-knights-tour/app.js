/**
 * UI & Visualisasi Interaktif Knight's Tour
 * Menggunakan engine KnightSolver dari solver.js
 */
(function () {
  'use strict';

  const S = window.KnightSolver;

  const state = {
    appMode: 'auto', // 'auto' | 'manual'
    tourMode: 'open', // 'open' | 'closed'
    boardStyle: 'diagram', // 'diagram' | 'chess'
    size: 8,
    startR: 0,
    startC: 4, // default e8 seperti ilustrasi slide 8
    showNumbers: true,
    showKnight: true,
    showDegrees: true,
    result: null,
    currentStep: 1, // 1..path.length
    playing: false,
    timerId: null,
    speedMs: 160,
    // Manual mode state
    manualPath: [],
    manualVisited: new Set(),
    manualHint: null,
  };

  // DOM refs
  const els = {
    appModeAuto: document.getElementById('app-mode-auto'),
    appModeManual: document.getElementById('app-mode-manual'),
    tourOpen: document.getElementById('tour-open'),
    tourClosed: document.getElementById('tour-closed'),
    boardSize: document.getElementById('board-size'),
    startInput: document.getElementById('start-input'),
    btnSetStart: document.getElementById('btn-set-start'),
    btnSolve: document.getElementById('btn-solve'),
    btnRandom: document.getElementById('btn-random'),
    styleDiagram: document.getElementById('style-diagram'),
    styleChess: document.getElementById('style-chess'),
    toggleNumbers: document.getElementById('toggle-numbers'),
    toggleKnight: document.getElementById('toggle-knight'),
    toggleDegrees: document.getElementById('toggle-degrees'),
    statusBadge: document.getElementById('status-badge'),
    stepCounter: document.getElementById('step-counter'),
    coordsRanks: document.getElementById('coords-ranks'),
    coordsFiles: document.getElementById('coords-files'),
    boardStage: document.getElementById('board-stage'),
    boardGrid: document.getElementById('board-grid'),
    routeSvg: document.getElementById('route-svg'),
    playbackBar: document.getElementById('playback-bar'),
    manualBar: document.getElementById('manual-bar'),
    btnFirst: document.getElementById('btn-first'),
    btnPrev: document.getElementById('btn-prev'),
    btnPlay: document.getElementById('btn-play'),
    btnNext: document.getElementById('btn-next'),
    btnLast: document.getElementById('btn-last'),
    stepSlider: document.getElementById('step-slider'),
    sliderStepVal: document.getElementById('slider-step-val'),
    speedSlider: document.getElementById('speed-slider'),
    speedVal: document.getElementById('speed-val'),
    btnManualUndo: document.getElementById('btn-manual-undo'),
    btnManualHint: document.getElementById('btn-manual-hint'),
    btnManualReset: document.getElementById('btn-manual-reset'),
    errorBox: document.getElementById('error-box'),
    statGraph: document.getElementById('stat-graph'),
    statTime: document.getElementById('stat-time'),
    statBacktracks: document.getElementById('stat-backtracks'),
    statValid: document.getElementById('stat-valid'),
    logicTitle: document.getElementById('logic-title'),
    logicSummary: document.getElementById('logic-summary'),
    candidateList: document.getElementById('candidate-list'),
    pathBox: document.getElementById('path-box'),
    btnExportPng: document.getElementById('btn-export-png'),
    btnCopyJson: document.getElementById('btn-copy-json'),
  };

  function createKnightSvg() {
    return `
      <svg class="knight-piece" viewBox="0 0 45 45" aria-hidden="true">
        <g fill="none" fill-rule="evenodd" stroke="#1c2420" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M 22,10 C 32.5,11 38.5,18 38,39 L 15,39 C 15,30 25,32.5 23,18" fill="#1c2420"/>
          <path d="M 24,18 C 24.38,20.91 18.45,25.37 16,27 C 13,29 13.18,31.34 11,31 C 9.958,30.06 12.41,27.96 11,28 C 10,28 11.19,29.23 10,30 C 9,30 5.997,31 6,26 C 6,24 12,14 12,14 C 12,14 13.89,12.1 14,10.5 C 13.27,9.506 13.5,8.5 13.5,7.5 C 14.5,6.5 16.5,10 16.5,10 L 18.5,10 C 18.5,10 19.28,8.008 21,7 C 22,7 22,10 22,10" fill="#1c2420"/>
          <circle cx="15" cy="15.5" r="1.2" fill="#ffffff" stroke="none"/>
          <path d="M 10,39 L 38,39" stroke="#ffffff" stroke-width="1.2"/>
        </g>
      </svg>
    `;
  }

  function stopPlayback() {
    state.playing = false;
    if (state.timerId) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
    els.btnPlay.textContent = 'Putar Animasi';
  }

  function startPlayback() {
    if (!state.result || !state.result.success) return;
    const total = state.result.path.length;
    if (state.currentStep >= total) {
      state.currentStep = 1;
    }
    state.playing = true;
    els.btnPlay.textContent = 'Jeda';
    if (state.timerId) clearInterval(state.timerId);
    state.timerId = setInterval(() => {
      if (state.currentStep < total) {
        state.currentStep++;
        render();
      } else {
        stopPlayback();
      }
    }, state.speedMs);
  }

  function buildBoardSkeleton() {
    const n = state.size;
    els.boardGrid.style.gridTemplateColumns = `repeat(${n}, 1fr)`;
    els.boardGrid.style.gridTemplateRows = `repeat(${n}, 1fr)`;
    els.boardGrid.innerHTML = '';

    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `square ${(r + c) % 2 === 0 ? 'light' : 'dark'}`;
        btn.dataset.r = String(r);
        btn.dataset.c = String(c);
        btn.setAttribute('aria-label', `Kotak ${S.toAlgebraic(r, c, n)}`);
        btn.addEventListener('click', () => onSquareClick(r, c));
        els.boardGrid.appendChild(btn);
      }
    }

    // Coordinates
    els.coordsRanks.innerHTML = '';
    els.coordsFiles.innerHTML = '';
    for (let i = 0; i < n; i++) {
      const rank = document.createElement('span');
      rank.textContent = String(n - i);
      els.coordsRanks.appendChild(rank);

      const file = document.createElement('span');
      file.textContent = String.fromCharCode(97 + i);
      els.coordsFiles.appendChild(file);
    }

    const total = n * n;
    els.stepSlider.max = String(total);
    const svgView = n * 100;
    els.routeSvg.setAttribute('viewBox', `0 0 ${svgView} ${svgView}`);
  }

  function onSquareClick(r, c) {
    if (state.appMode === 'auto') {
      state.startR = r;
      state.startC = c;
      els.startInput.value = S.toAlgebraic(r, c, state.size);
      runAutoSolve();
      return;
    }

    // Manual Mode
    if (state.manualPath.length === 0) {
      initManualFrom(r, c);
      render();
      return;
    }

    const last = state.manualPath[state.manualPath.length - 1];
    const key = `${r},${c}`;
    if (!state.manualVisited.has(key) && S.isKnightMove(last.r, last.c, r, c)) {
      state.manualPath.push({
        step: state.manualPath.length + 1,
        r,
        c,
        notation: S.toAlgebraic(r, c, state.size),
      });
      state.manualVisited.add(key);
      state.manualHint = null;
      render();
    }
  }

  function initManualFrom(r, c) {
    state.startR = r;
    state.startC = c;
    els.startInput.value = S.toAlgebraic(r, c, state.size);
    state.manualPath = [
      {
        step: 1,
        r,
        c,
        notation: S.toAlgebraic(r, c, state.size),
      },
    ];
    state.manualVisited = new Set([`${r},${c}`]);
    state.manualHint = null;
  }

  function runAutoSolve() {
    stopPlayback();
    state.result = S.solveKnightTour({
      size: state.size,
      startR: state.startR,
      startC: state.startC,
      mode: state.tourMode,
    });
    if (state.result.success) {
      state.currentStep = state.result.path.length;
    } else {
      state.currentStep = 1;
    }
    render();
  }

  function render() {
    const n = state.size;
    const total = n * n;
    els.boardStage.className = `board-stage style-${state.boardStyle}`;

    const graphStats = S.getGraphStats(n);
    els.statGraph.textContent = `${graphStats.vertices} / ${graphStats.edges}`;

    let activePath = [];
    let activeStepIdx = 0; // 0-based index of current head
    let candidatesMap = new Map();
    let legalManualSet = new Set();

    if (state.appMode === 'auto') {
      els.playbackBar.hidden = false;
      els.manualBar.hidden = true;

      if (state.result && state.result.success) {
        els.errorBox.hidden = true;
        const limit = Math.min(state.currentStep, state.result.path.length);
        activePath = state.result.path.slice(0, limit);
        activeStepIdx = limit - 1;

        els.statusBadge.className = 'status-badge';
        els.statusBadge.textContent =
          state.tourMode === 'closed'
            ? 'Closed Tour • Hamiltonian Cycle'
            : 'Open Tour • Hamiltonian Path';
        els.stepCounter.textContent = `${limit} / ${total}`;
        els.stepSlider.value = String(limit);
        els.sliderStepVal.textContent = String(limit);

        els.statTime.textContent = `${state.result.stats.timeMs} ms`;
        els.statBacktracks.textContent = String(state.result.stats.backtracks);
        els.statValid.textContent = 'VALID';

        const traceItem = state.result.stepsTrace[activeStepIdx];
        if (traceItem) {
          for (const cand of traceItem.candidates) {
            candidatesMap.set(`${cand.r},${cand.c}`, cand);
          }
          renderLogicCardAuto(traceItem, limit === total);
        }
      } else {
        const errMsg = state.result ? state.result.reason : 'Belum dihitung.';
        els.errorBox.hidden = false;
        els.errorBox.textContent = errMsg;
        els.statusBadge.className = 'status-badge error';
        els.statusBadge.textContent = 'Tidak Memungkinkan';
        els.stepCounter.textContent = `0 / ${total}`;
        els.statTime.textContent = state.result ? `${state.result.stats.timeMs} ms` : '-';
        els.statBacktracks.textContent = state.result ? String(state.result.stats.backtracks) : '-';
        els.statValid.textContent = 'GAGAL';
        els.logicTitle.textContent = 'Analisis Ketidakmungkinan';
        els.logicSummary.textContent = errMsg;
        els.candidateList.innerHTML = '';
        activePath = [{ step: 1, r: state.startR, c: state.startC, notation: S.toAlgebraic(state.startR, state.startC, n) }];
        activeStepIdx = 0;
      }
    } else {
      // Manual Mode
      els.playbackBar.hidden = true;
      els.manualBar.hidden = false;
      els.errorBox.hidden = true;

      activePath = state.manualPath;
      activeStepIdx = activePath.length - 1;
      const head = activePath[activeStepIdx];
      const legal = S.getLegalMoves(head.r, head.c, n, state.manualVisited);
      for (const mv of legal) {
        legalManualSet.add(`${mv.r},${mv.c}`);
        candidatesMap.set(`${mv.r},${mv.c}`, {
          ...mv,
          chosen: state.manualHint && state.manualHint.r === mv.r && state.manualHint.c === mv.c,
        });
      }

      const done = activePath.length === total;
      const isClosedValid =
        done && S.isKnightMove(head.r, head.c, activePath[0].r, activePath[0].c);

      els.statusBadge.className = done ? 'status-badge' : 'status-badge manual';
      if (done) {
        els.statusBadge.textContent = isClosedValid
          ? 'Selesai! Closed Tour Terbentuk'
          : 'Selesai! Open Tour Terbentuk';
      } else if (legal.length === 0) {
        els.statusBadge.className = 'status-badge error';
        els.statusBadge.textContent = 'Jalan Buntu! Gunakan Undo';
      } else {
        els.statusBadge.textContent = `Mode Manual • ${legal.length} langkah legal`;
      }

      els.stepCounter.textContent = `${activePath.length} / ${total}`;
      els.statTime.textContent = 'Manual';
      els.statBacktracks.textContent = '-';
      els.statValid.textContent = done ? (isClosedValid ? 'CLOSED' : 'OPEN') : 'PROSES';

      els.logicTitle.textContent = 'Langkah Legal & Hint Warnsdorff';
      els.logicSummary.textContent = done
        ? `Semua ${total} kotak berhasil dikunjungi secara manual!`
        : `Dari ${head.notation}, tersedia ${legal.length} kotak legal. Nilai d = jumlah jalan keluar berikutnya (pilih d terkecil).`;

      els.candidateList.innerHTML = '';
      for (const mv of legal) {
        const chip = document.createElement('span');
        const isHint = state.manualHint && state.manualHint.r === mv.r && state.manualHint.c === mv.c;
        chip.className = `cand-chip${isHint ? ' chosen' : ''}`;
        chip.textContent = `${mv.notation} (d=${mv.degree})`;
        els.candidateList.appendChild(chip);
      }
    }

    // Map visited steps
    const stepLookup = new Map();
    for (let i = 0; i < activePath.length; i++) {
      stepLookup.set(`${activePath[i].r},${activePath[i].c}`, activePath[i].step);
    }

    const headNode = activePath[activeStepIdx];
    const squares = els.boardGrid.children;
    for (let idx = 0; idx < squares.length; idx++) {
      const sq = squares[idx];
      const r = Number(sq.dataset.r);
      const c = Number(sq.dataset.c);
      const key = `${r},${c}`;
      const stepNum = stepLookup.get(key);
      const isStart = r === state.startR && c === state.startC;
      const isCurr = headNode && r === headNode.r && c === headNode.c;

      sq.className = `square ${(r + c) % 2 === 0 ? 'light' : 'dark'}`;
      if (isStart) sq.classList.add('is-start');
      if (isCurr) sq.classList.add('is-current');
      if (state.appMode === 'manual' && legalManualSet.has(key)) {
        sq.classList.add('is-legal-manual');
      }

      let inner = '';
      if (state.showNumbers && stepNum) {
        inner += `<span class="square-step">${stepNum}</span>`;
      }
      if (state.showDegrees && candidatesMap.has(key)) {
        const cand = candidatesMap.get(key);
        inner += `<span class="square-degree${cand.chosen ? ' is-best' : ''}">d=${cand.degree}</span>`;
      }
      if (state.showKnight && isCurr) {
        inner += createKnightSvg();
      }
      sq.innerHTML = inner;
    }

    renderRouteSvg(activePath, n);
    renderPathBox(activePath.length);
  }

  function renderLogicCardAuto(traceItem, isFinalStep) {
    els.logicTitle.textContent = `Keputusan Langkah #${traceItem.step} (${traceItem.current.notation})`;
    els.candidateList.innerHTML = '';

    if (isFinalStep || !traceItem.next) {
      if (state.tourMode === 'closed') {
        els.logicSummary.textContent = `Langkah terakhir di ${traceItem.current.notation}. Kotak ini terhubung langsung ke kotak awal (${S.toAlgebraic(state.startR, state.startC, state.size)}) membentuk Hamiltonian Cycle.`;
      } else {
        els.logicSummary.textContent = `Langkah terakhir tercapai di ${traceItem.current.notation}. Seluruh ${state.size * state.size} kotak telah dikunjungi (Hamiltonian Path).`;
      }
      return;
    }

    const cands = traceItem.candidates;
    els.logicSummary.textContent = `Dari ${traceItem.current.notation}, aturan Warnsdorff memilih ${traceItem.next.notation} karena memiliki onward degree paling optimal di antara ${cands.length} kandidat:`;

    for (const cand of cands) {
      const chip = document.createElement('span');
      chip.className = `cand-chip${cand.chosen ? ' chosen' : ''}`;
      chip.textContent = `${cand.notation} (d=${cand.degree})${cand.chosen ? ' ✓' : ''}`;
      els.candidateList.appendChild(chip);
    }
  }

  function renderRouteSvg(activePath, n) {
    if (!activePath || activePath.length === 0) {
      els.routeSvg.innerHTML = '';
      return;
    }

    const isDiagram = state.boardStyle === 'diagram';
    const strokeColor = isDiagram ? '#111614' : '#164836';
    const closedColor = '#c26422';
    const total = n * n;

    const points = activePath.map((p) => ({
      x: p.c * 100 + 50,
      y: p.r * 100 + 50,
    }));

    let svg = `
      <defs>
        <marker id="arrow-end" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
          <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="${strokeColor}" />
        </marker>
        <marker id="arrow-closed" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
          <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="${closedColor}" />
        </marker>
      </defs>
    `;

    // Titik awal (dot hitam/aksen seperti diagram slide 8)
    const startPt = points[0];
    svg += `<circle cx="${startPt.x}" cy="${startPt.y}" r="11" fill="${strokeColor}" />`;

    if (points.length >= 2) {
      // Segmen 1..n-2 tanpa panah, segmen terakhir dengan panah akhir
      if (points.length > 2) {
        const bodyPoints = points
          .slice(0, points.length - 1)
          .map((pt) => `${pt.x},${pt.y}`)
          .join(' ');
        svg += `<polyline points="${bodyPoints}" fill="none" stroke="${strokeColor}" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" />`;
      }

      const prevLast = points[points.length - 2];
      const last = points[points.length - 1];
      // Pendekkan sedikit ujung panah supaya arrowhead pas di tengah kotak
      const dx = last.x - prevLast.x;
      const dy = last.y - prevLast.y;
      const len = Math.hypot(dx, dy) || 1;
      const shrink = 14;
      const endX = last.x - (dx / len) * shrink;
      const endY = last.y - (dy / len) * shrink;

      svg += `<line x1="${prevLast.x}" y1="${prevLast.y}" x2="${endX}" y2="${endY}" stroke="${strokeColor}" stroke-width="4.2" stroke-linecap="round" marker-end="url(#arrow-end)" />`;

      // Jika closed tour selesai penuh, tampilkan garis putus-putus penutup ke kotak awal
      const isCompleteClosed =
        state.tourMode === 'closed' &&
        activePath.length === total &&
        S.isKnightMove(
          activePath[activePath.length - 1].r,
          activePath[activePath.length - 1].c,
          activePath[0].r,
          activePath[0].c
        );

      if (isCompleteClosed) {
        const cdx = startPt.x - last.x;
        const cdy = startPt.y - last.y;
        const clen = Math.hypot(cdx, cdy) || 1;
        const cEndX = startPt.x - (cdx / clen) * 16;
        const cEndY = startPt.y - (cdy / clen) * 16;
        svg += `<line x1="${last.x}" y1="${last.y}" x2="${cEndX}" y2="${cEndY}" stroke="${closedColor}" stroke-width="3.6" stroke-dasharray="10 7" stroke-linecap="round" marker-end="url(#arrow-closed)" />`;
      }
    }

    els.routeSvg.innerHTML = svg;
  }

  function renderPathBox(limit) {
    const path = state.appMode === 'auto' ? (state.result ? state.result.path : []) : state.manualPath;
    els.pathBox.innerHTML = '';

    for (let i = 0; i < path.length; i++) {
      const node = path[i];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'path-node';
      if (i + 1 === limit) {
        btn.classList.add('active');
      } else if (i + 1 < limit) {
        btn.classList.add('visited');
      }
      btn.textContent = `${node.step}.${node.notation}`;
      if (state.appMode === 'auto') {
        btn.addEventListener('click', () => {
          stopPlayback();
          state.currentStep = node.step;
          render();
        });
      }
      els.pathBox.appendChild(btn);
    }
  }

  function exportPng() {
    const n = state.size;
    const cell = 80;
    const pad = 36;
    const boardPx = n * cell;
    const canvas = document.createElement('canvas');
    canvas.width = boardPx + pad * 2;
    canvas.height = boardPx + pad * 2;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw grid
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const x = pad + c * cell;
        const y = pad + r * cell;
        if (state.boardStyle === 'chess') {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#efe8d8' : '#c5ad86';
        } else {
          ctx.fillStyle = '#ffffff';
        }
        ctx.fillRect(x, y, cell, cell);
        ctx.strokeStyle = state.boardStyle === 'chess' ? 'rgba(28,36,32,0.2)' : '#c6c9cc';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, cell, cell);
      }
    }

    ctx.strokeStyle = '#1c2420';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(pad, pad, boardPx, boardPx);

    // Coordinates
    ctx.fillStyle = '#56635c';
    ctx.font = '600 13px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < n; i++) {
      ctx.fillText(String(n - i), pad / 2, pad + i * cell + cell / 2);
      ctx.fillText(String.fromCharCode(97 + i), pad + i * cell + cell / 2, pad + boardPx + pad / 2);
    }

    const activePath =
      state.appMode === 'auto'
        ? state.result && state.result.success
          ? state.result.path.slice(0, state.currentStep)
          : []
        : state.manualPath;

    if (state.showNumbers) {
      ctx.fillStyle = 'rgba(28,36,32,0.75)';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      for (const p of activePath) {
        ctx.fillText(String(p.step), pad + p.c * cell + 5, pad + p.r * cell + 4);
      }
    }

    if (activePath.length > 0) {
      const pts = activePath.map((p) => ({
        x: pad + p.c * cell + cell / 2,
        y: pad + p.r * cell + cell / 2,
      }));
      ctx.fillStyle = '#111614';
      ctx.beginPath();
      ctx.arc(pts[0].x, pts[0].y, 7, 0, Math.PI * 2);
      ctx.fill();

      if (pts.length >= 2) {
        ctx.strokeStyle = '#111614';
        ctx.lineWidth = 3;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) {
          ctx.lineTo(pts[i].x, pts[i].y);
        }
        ctx.stroke();

        // Arrowhead on last segment
        const p1 = pts[pts.length - 2];
        const p2 = pts[pts.length - 1];
        const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
        const headLen = 13;
        ctx.beginPath();
        ctx.moveTo(p2.x, p2.y);
        ctx.lineTo(p2.x - headLen * Math.cos(angle - Math.PI / 6), p2.y - headLen * Math.sin(angle - Math.PI / 6));
        ctx.lineTo(p2.x - headLen * Math.cos(angle + Math.PI / 6), p2.y - headLen * Math.sin(angle + Math.PI / 6));
        ctx.closePath();
        ctx.fill();
      }
    }

    const link = document.createElement('a');
    link.download = `knights-tour-${state.size}x${state.size}-${state.tourMode}-${S.toAlgebraic(state.startR, state.startC, state.size)}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  function copyJson() {
    const path =
      state.appMode === 'auto'
        ? state.result
          ? state.result.path
          : []
        : state.manualPath;
    const payload = {
      boardSize: `${state.size}x${state.size}`,
      mode: state.tourMode,
      start: S.toAlgebraic(state.startR, state.startC, state.size),
      totalSteps: path.length,
      route: path.map((p) => p.notation),
    };
    const text = JSON.stringify(payload, null, 2);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        const old = els.btnCopyJson.textContent;
        els.btnCopyJson.textContent = 'Tersalin!';
        setTimeout(() => {
          els.btnCopyJson.textContent = old;
        }, 1400);
      });
    }
  }

  // Wire events
  els.appModeAuto.addEventListener('click', () => {
    state.appMode = 'auto';
    els.appModeAuto.classList.add('active');
    els.appModeManual.classList.remove('active');
    runAutoSolve();
  });

  els.appModeManual.addEventListener('click', () => {
    stopPlayback();
    state.appMode = 'manual';
    els.appModeManual.classList.add('active');
    els.appModeAuto.classList.remove('active');
    initManualFrom(state.startR, state.startC);
    render();
  });

  els.tourOpen.addEventListener('click', () => {
    state.tourMode = 'open';
    els.tourOpen.classList.add('active');
    els.tourClosed.classList.remove('active');
    if (state.appMode === 'auto') runAutoSolve();
    else render();
  });

  els.tourClosed.addEventListener('click', () => {
    state.tourMode = 'closed';
    els.tourClosed.classList.add('active');
    els.tourOpen.classList.remove('active');
    if (state.appMode === 'auto') runAutoSolve();
    else render();
  });

  els.boardSize.addEventListener('change', () => {
    state.size = Number(els.boardSize.value);
    if (state.startR >= state.size) state.startR = 0;
    if (state.startC >= state.size) state.startC = 0;
    els.startInput.value = S.toAlgebraic(state.startR, state.startC, state.size);
    buildBoardSkeleton();
    if (state.appMode === 'auto') runAutoSolve();
    else {
      initManualFrom(state.startR, state.startC);
      render();
    }
  });

  function applyStartInput() {
    const parsed = S.fromAlgebraic(els.startInput.value, state.size);
    if (!parsed) {
      els.errorBox.hidden = false;
      els.errorBox.textContent = `Koordinat "${els.startInput.value}" tidak valid untuk papan ${state.size}×${state.size}. Gunakan contoh: a1, e4, h8.`;
      return;
    }
    state.startR = parsed.r;
    state.startC = parsed.c;
    if (state.appMode === 'auto') runAutoSolve();
    else {
      initManualFrom(state.startR, state.startC);
      render();
    }
  }

  els.btnSetStart.addEventListener('click', applyStartInput);
  els.startInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') applyStartInput();
  });

  els.btnSolve.addEventListener('click', () => {
    if (state.appMode === 'manual') {
      els.appModeAuto.click();
    } else {
      runAutoSolve();
    }
  });

  els.btnRandom.addEventListener('click', () => {
    state.startR = Math.floor(Math.random() * state.size);
    state.startC = Math.floor(Math.random() * state.size);
    els.startInput.value = S.toAlgebraic(state.startR, state.startC, state.size);
    if (state.appMode === 'auto') runAutoSolve();
    else {
      initManualFrom(state.startR, state.startC);
      render();
    }
  });

  els.styleDiagram.addEventListener('click', () => {
    state.boardStyle = 'diagram';
    els.styleDiagram.classList.add('active');
    els.styleChess.classList.remove('active');
    render();
  });

  els.styleChess.addEventListener('click', () => {
    state.boardStyle = 'chess';
    els.styleChess.classList.add('active');
    els.styleDiagram.classList.remove('active');
    render();
  });

  els.toggleNumbers.addEventListener('change', () => {
    state.showNumbers = els.toggleNumbers.checked;
    render();
  });
  els.toggleKnight.addEventListener('change', () => {
    state.showKnight = els.toggleKnight.checked;
    render();
  });
  els.toggleDegrees.addEventListener('change', () => {
    state.showDegrees = els.toggleDegrees.checked;
    render();
  });

  els.btnFirst.addEventListener('click', () => {
    stopPlayback();
    state.currentStep = 1;
    render();
  });
  els.btnPrev.addEventListener('click', () => {
    stopPlayback();
    if (state.currentStep > 1) {
      state.currentStep--;
      render();
    }
  });
  els.btnNext.addEventListener('click', () => {
    stopPlayback();
    if (state.result && state.currentStep < state.result.path.length) {
      state.currentStep++;
      render();
    }
  });
  els.btnLast.addEventListener('click', () => {
    stopPlayback();
    if (state.result && state.result.success) {
      state.currentStep = state.result.path.length;
      render();
    }
  });
  els.btnPlay.addEventListener('click', () => {
    if (state.playing) stopPlayback();
    else startPlayback();
  });

  els.stepSlider.addEventListener('input', () => {
    stopPlayback();
    state.currentStep = Number(els.stepSlider.value);
    render();
  });

  els.speedSlider.addEventListener('input', () => {
    state.speedMs = Number(els.speedSlider.value);
    els.speedVal.textContent = `${state.speedMs} ms`;
    if (state.playing) startPlayback();
  });

  els.btnManualUndo.addEventListener('click', () => {
    if (state.manualPath.length > 1) {
      const removed = state.manualPath.pop();
      state.manualVisited.delete(`${removed.r},${removed.c}`);
      state.manualHint = null;
      render();
    }
  });

  els.btnManualHint.addEventListener('click', () => {
    if (state.manualPath.length === 0) return;
    const head = state.manualPath[state.manualPath.length - 1];
    const legal = S.getLegalMoves(head.r, head.c, state.size, state.manualVisited);
    if (legal.length > 0) {
      state.manualHint = legal[0];
      render();
    }
  });

  els.btnManualReset.addEventListener('click', () => {
    initManualFrom(state.startR, state.startC);
    render();
  });

  els.btnExportPng.addEventListener('click', exportPng);
  els.btnCopyJson.addEventListener('click', copyJson);

  // Init
  buildBoardSkeleton();
  els.startInput.value = S.toAlgebraic(state.startR, state.startC, state.size);
  runAutoSolve();
})();
