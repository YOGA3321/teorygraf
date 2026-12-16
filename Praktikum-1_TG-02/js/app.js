(function () {
  'use strict';

  const Algo = window.LMISAlgorithms;
  const Layout = window.LMISTreeLayout;
  const RendererMod = window.LMISTreeRenderer;

  const PRESETS = {
    slide3: '4, 1, 13, 7, 0, 2, 8, 11, 3',
    descending: '9, 7, 5, 3, 1',
    negdec: '-3, 5, -1, 0, 4, 2, 8, -2, 6.5',
    duplicates: '3, 1, 3, 2, 3, 4',
    classic: '10, 9, 2, 5, 3, 7, 101, 18'
  };

  const SLIDE3_ARRAY = [4, 1, 13, 7, 0, 2, 8, 11, 3];

  const state = {
    analysis: null,
    layout: null,
    selectedPathIndices: null,
    selectedPathKey: null,
    animTimer: null,
    animActive: false,
    animPlaying: false,
    animMode: 'bfs',
    animStep: 0
  };

  // DOM Elements
  const els = {
    themeToggleBtn: document.getElementById('themeToggleBtn'),
    themeToggleLabel: document.getElementById('themeToggleLabel'),
    sequenceInput: document.getElementById('sequenceInput'),
    inputFeedback: document.getElementById('inputFeedback'),
    processBtn: document.getElementById('processBtn'),
    fileImportInput: document.getElementById('fileImportInput'),
    presetList: document.getElementById('presetList'),
    randCount: document.getElementById('randCount'),
    randMin: document.getElementById('randMin'),
    randMax: document.getElementById('randMax'),
    randAllowDup: document.getElementById('randAllowDup'),
    randomBtn: document.getElementById('randomBtn'),
    dedupeByValueChk: document.getElementById('dedupeByValueChk'),
    treeNoticeBox: document.getElementById('treeNoticeBox'),
    consistencyBadge: document.getElementById('consistencyBadge'),
    kpiMaxLength: document.getElementById('kpiMaxLength'),
    kpiPathCount: document.getElementById('kpiPathCount'),
    clearPathBtn: document.getElementById('clearPathBtn'),
    lmisPathsList: document.getElementById('lmisPathsList'),
    sequenceBar: document.getElementById('sequenceBar'),
    zoomInBtn: document.getElementById('zoomInBtn'),
    zoomOutBtn: document.getElementById('zoomOutBtn'),
    zoomFitBtn: document.getElementById('zoomFitBtn'),
    zoomResetBtn: document.getElementById('zoomResetBtn'),
    zoomLabel: document.getElementById('zoomLabel'),
    animModeSelect: document.getElementById('animModeSelect'),
    animPlayBtn: document.getElementById('animPlayBtn'),
    animPrevBtn: document.getElementById('animPrevBtn'),
    animNextBtn: document.getElementById('animNextBtn'),
    animResetBtn: document.getElementById('animResetBtn'),
    animSpeedSelect: document.getElementById('animSpeedSelect'),
    animStepLabel: document.getElementById('animStepLabel'),
    exportSvgBtn: document.getElementById('exportSvgBtn'),
    exportPngBtn: document.getElementById('exportPngBtn'),
    exportTxtBtn: document.getElementById('exportTxtBtn'),
    treeSvgHost: document.getElementById('treeSvgHost'),
    nodeTooltip: document.getElementById('nodeTooltip'),
    emptyState: document.getElementById('emptyState'),
    propVertices: document.getElementById('propVertices'),
    propEdges: document.getElementById('propEdges'),
    propTheorem22: document.getElementById('propTheorem22'),
    propHeight: document.getElementById('propHeight'),
    propPendant: document.getElementById('propPendant'),
    propInternal: document.getElementById('propInternal'),
    slide3NoteBox: document.getElementById('slide3NoteBox'),
    cmpTreeLen: document.getElementById('cmpTreeLen'),
    cmpTreeCount: document.getElementById('cmpTreeCount'),
    cmpTreeTime: document.getElementById('cmpTreeTime'),
    cmpDpLen: document.getElementById('cmpDpLen'),
    cmpDpSample: document.getElementById('cmpDpSample'),
    cmpDpTime: document.getElementById('cmpDpTime'),
    cmpPatLen: document.getElementById('cmpPatLen'),
    cmpPatSample: document.getElementById('cmpPatSample'),
    cmpPatTime: document.getElementById('cmpPatTime'),
    dpTableBody: document.getElementById('dpTableBody'),
    patienceTableBody: document.getElementById('patienceTableBody')
  };

  const renderer = new RendererMod.TreeRenderer(els.treeSvgHost, els.nodeTooltip, {
    onZoomChange: function (scale) {
      els.zoomLabel.textContent = Math.round(scale * 100) + '%';
    },
    onNodeClick: function (node) {
      if (!node || node.isRoot) {
        selectPath(null, null);
        return;
      }
      if (node.isOptimal && state.analysis && node.level === state.analysis.tree.maxLength) {
        const key = node.pathIndices.join(',');
        if (state.selectedPathKey === key) {
          selectPath(null, null);
        } else {
          selectPath(node.pathIndices, key);
        }
      }
    }
  });

  function isSameNumericSequence(a, b) {
    if (!a || !b || a.length !== b.length) {
      return false;
    }
    for (let i = 0; i < a.length; i += 1) {
      if (a[i] !== b[i]) {
        return false;
      }
    }
    return true;
  }

  function formatNum(v) {
    if (v === null || v === undefined) {
      return '-';
    }
    return Number.isInteger(v) ? String(v) : String(Number(v.toFixed(4)));
  }

  function getOptions() {
    const strictVal = document.querySelector('input[name="strictMode"]:checked').value;
    const treeModeVal = document.querySelector('input[name="treeMode"]:checked').value;
    return {
      strict: strictVal === 'strict',
      prunedOnly: treeModeVal === 'pruned',
      maxNodes: 800,
      dedupeByValue: els.dedupeByValueChk.checked
    };
  }

  function showFeedback(type, message) {
    if (!message) {
      els.inputFeedback.hidden = true;
      els.inputFeedback.textContent = '';
      els.inputFeedback.className = 'feedback-box';
      return;
    }
    els.inputFeedback.hidden = false;
    els.inputFeedback.textContent = message;
    els.inputFeedback.className = 'feedback-box ' + (type === 'error' ? 'is-error' : 'is-warning');
  }

  function stopAnimation(resetToFull) {
    if (state.animTimer) {
      clearInterval(state.animTimer);
      state.animTimer = null;
    }
    state.animPlaying = false;
    els.animPlayBtn.textContent = '▶ Play';

    if (resetToFull) {
      state.animActive = false;
      state.animStep = 0;
      renderer.setAnimationState({ active: false, mode: state.animMode, step: 0 });
      updateAnimLabel();
    }
  }

  function updateAnimLabel() {
    const total = state.analysis ? state.analysis.tree.nodes.length : 0;
    if (!state.animActive || total === 0) {
      els.animStepLabel.textContent = 'Semua simpul (' + total + ')';
    } else {
      els.animStepLabel.textContent = 'Langkah ' + (state.animStep + 1) + ' / ' + total;
    }
  }

  function applyAnimStep(stepIdx) {
    if (!state.analysis) {
      return;
    }
    const maxStep = Math.max(0, state.analysis.tree.nodes.length - 1);
    state.animActive = true;
    state.animStep = Math.max(0, Math.min(maxStep, stepIdx));
    renderer.setAnimationState({
      active: true,
      mode: state.animMode,
      step: state.animStep
    });
    updateAnimLabel();
  }

  function togglePlayAnimation() {
    if (!state.analysis || state.analysis.tree.nodes.length <= 1) {
      return;
    }
    if (state.animPlaying) {
      stopAnimation(false);
      return;
    }

    const maxStep = state.analysis.tree.nodes.length - 1;
    if (!state.animActive || state.animStep >= maxStep) {
      applyAnimStep(0);
    }

    state.animPlaying = true;
    els.animPlayBtn.textContent = '⏸ Pause';

    const delay = Math.max(40, Number(els.animSpeedSelect.value) || 350);
    state.animTimer = setInterval(function () {
      if (state.animStep >= maxStep) {
        stopAnimation(false);
        return;
      }
      applyAnimStep(state.animStep + 1);
    }, delay);
  }

  function selectPath(indices, key) {
    state.selectedPathIndices = indices ? indices.slice() : null;
    state.selectedPathKey = key || null;
    els.clearPathBtn.hidden = !state.selectedPathIndices;

    renderer.setSelectedPath(state.selectedPathIndices);
    renderSequenceBar();
    renderPathsList();
  }

  function renderSequenceBar() {
    els.sequenceBar.innerHTML = '';
    if (!state.analysis || state.analysis.values.length === 0) {
      els.sequenceBar.innerHTML = '<span style="color:var(--text-soft);font-size:12px;">(Kosong)</span>';
      return;
    }

    const selectedSet = new Set(state.selectedPathIndices || []);
    const values = state.analysis.values;

    for (let i = 0; i < values.length; i += 1) {
      const chip = document.createElement('div');
      chip.className = 'seq-chip' + (selectedSet.has(i) ? ' is-highlighted' : '');

      const valSpan = document.createElement('span');
      valSpan.className = 'seq-val';
      valSpan.textContent = formatNum(values[i]);

      const idxSpan = document.createElement('span');
      idxSpan.className = 'seq-idx';
      idxSpan.textContent = 'a[' + i + ']';

      chip.appendChild(valSpan);
      chip.appendChild(idxSpan);
      els.sequenceBar.appendChild(chip);
    }
  }

  function renderPathsList() {
    els.lmisPathsList.innerHTML = '';
    if (!state.analysis) {
      return;
    }

    const paths = state.analysis.tree.allLmisPaths;
    if (paths.length === 0) {
      els.lmisPathsList.innerHTML =
        '<div style="color:var(--text-soft);font-size:12.5px;padding:6px 0;">Tidak ada subsequence (input kosong).</div>';
      return;
    }

    const maxDisplay = 150;
    const count = Math.min(paths.length, maxDisplay);

    for (let i = 0; i < count; i += 1) {
      const p = paths[i];
      const key = p.indices.join(',');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'path-item' + (state.selectedPathKey === key ? ' is-selected' : '');

      const leftSpan = document.createElement('span');
      leftSpan.textContent = (i + 1) + '. [' + p.values.map(formatNum).join(', ') + ']';

      const rightSpan = document.createElement('span');
      rightSpan.className = 'path-idx-tag';
      rightSpan.textContent = 'idx: ' + p.indices.join(',');

      btn.appendChild(leftSpan);
      btn.appendChild(rightSpan);

      btn.addEventListener('click', function () {
        if (state.selectedPathKey === key) {
          selectPath(null, null);
        } else {
          selectPath(p.indices, key);
        }
      });

      els.lmisPathsList.appendChild(btn);
    }

    if (paths.length > maxDisplay) {
      const note = document.createElement('div');
      note.style.cssText = 'font-size:11.5px;color:var(--text-soft);padding:4px 2px;';
      note.textContent =
        'Menampilkan ' + maxDisplay + ' dari ' + paths.length + ' jalur yang diekspansi.';
      els.lmisPathsList.appendChild(note);
    }
  }

  function renderGraphProperties() {
    const props = state.analysis.tree.properties;
    els.propVertices.textContent = props.vertexCount.toLocaleString('id-ID');
    els.propEdges.textContent = props.edgeCount.toLocaleString('id-ID');
    els.propTheorem22.textContent = props.theorem22Holds ? 'Terpenuhi (' + props.edgeCount + ' = ' + props.vertexCount + ' - 1)' : 'Tidak';
    els.propTheorem22.className = 'prop-val ' + (props.theorem22Holds ? 'ok' : '');
    els.propHeight.textContent = String(props.height);
    els.propPendant.textContent = props.pendantCount + ' / ' + props.leafCount;
    els.propInternal.textContent = String(props.internalCount);
  }

  function renderDpAndComparisonTab() {
    const a = state.analysis;
    const tree = a.tree;
    const dp = a.dp;
    const pat = a.patience;

    els.cmpTreeLen.textContent = String(tree.maxLength);
    els.cmpTreeCount.textContent =
      tree.properties.totalLmisCount.toLocaleString('id-ID') +
      (tree.meta.dedupeByValue ? ' (unik nilai: ' + tree.allLmisPaths.length + ')' : '');
    els.cmpTreeTime.textContent = tree.meta.durationMs.toFixed(2) + ' ms';

    els.cmpDpLen.textContent = String(dp.maxLength);
    els.cmpDpSample.textContent = '[' + dp.sampleSequence.map(formatNum).join(', ') + ']';
    els.cmpDpTime.textContent = dp.durationMs.toFixed(2) + ' ms';

    els.cmpPatLen.textContent = String(pat.maxLength);
    els.cmpPatSample.textContent = '[' + pat.sampleSequence.map(formatNum).join(', ') + ']';
    els.cmpPatTime.textContent = pat.durationMs.toFixed(2) + ' ms';

    // DP Table
    els.dpTableBody.innerHTML = '';
    if (dp.rows.length === 0) {
      els.dpTableBody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-soft);">Tidak ada data</td></tr>';
    } else {
      for (let i = 0; i < dp.rows.length; i += 1) {
        const r = dp.rows[i];
        const tr = document.createElement('tr');
        if (r.isMaxEnd) {
          tr.className = 'is-max-row';
        }
        const predStr = r.prevIndex === -1 ? '− (awal)' : 'a[' + r.prevIndex + '] = ' + formatNum(r.prevValue);
        tr.innerHTML =
          '<td>' + r.index + '</td>' +
          '<td><strong>' + formatNum(r.value) + '</strong></td>' +
          '<td><strong>' + r.dpLength + '</strong></td>' +
          '<td>' + predStr + '</td>' +
          '<td><code>[' + r.subsequence.map(formatNum).join(', ') + ']</code></td>';
        els.dpTableBody.appendChild(tr);
      }
    }

    // Patience Table
    els.patienceTableBody.innerHTML = '';
    if (pat.trace.length === 0) {
      els.patienceTableBody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-soft);">Tidak ada data</td></tr>';
    } else {
      for (let i = 0; i < pat.trace.length; i += 1) {
        const t = pat.trace[i];
        const tr = document.createElement('tr');
        tr.innerHTML =
          '<td>' + t.step + '</td>' +
          '<td><strong>' + formatNum(t.value) + '</strong> (idx ' + t.index + ')</td>' +
          '<td>#' + (t.pileIndex + 1) + '</td>' +
          '<td>' + t.action + '</td>' +
          '<td><code>[' + t.tailsSnapshot.map(formatNum).join(', ') + ']</code></td>';
        els.patienceTableBody.appendChild(tr);
      }
    }
  }

  function runAnalysisAndRender() {
    stopAnimation(true);

    const parsed = Algo.parseSequence(els.sequenceInput.value);
    if (parsed.invalidTokens.length > 0) {
      showFeedback(
        'error',
        'Token bukan bilangan valid ditemukan dan diabaikan: ' + parsed.invalidTokens.join(', ')
      );
    } else {
      showFeedback(null, '');
    }

    const values = parsed.values;
    const opts = getOptions();
    const analysis = Algo.runFullAnalysis(values, opts);
    state.analysis = analysis;
    state.selectedPathIndices = null;
    state.selectedPathKey = null;
    els.clearPathBtn.hidden = true;

    // Notice (auto-pruned / truncated)
    if (analysis.tree.meta.notice) {
      els.treeNoticeBox.hidden = false;
      els.treeNoticeBox.textContent = analysis.tree.meta.notice;
    } else {
      els.treeNoticeBox.hidden = true;
      els.treeNoticeBox.textContent = '';
    }

    // Consistency badge
    if (analysis.isConsistent) {
      els.consistencyBadge.className = 'status-badge is-ok';
      els.consistencyBadge.textContent = '✓ Tree = DP = O(n log n)';
    } else {
      els.consistencyBadge.className = 'status-badge is-warn';
      els.consistencyBadge.textContent = '⚠ Terbatas Batas Simpul';
    }

    // KPIs
    els.kpiMaxLength.textContent = String(analysis.tree.maxLength);
    if (opts.dedupeByValue) {
      els.kpiPathCount.textContent =
        analysis.tree.allLmisPaths.length + ' (total ' + analysis.tree.properties.totalLmisCount + ')';
    } else {
      els.kpiPathCount.textContent = analysis.tree.properties.totalLmisCount.toLocaleString('id-ID');
    }

    // Slide 3 educational note
    const isSlide3 = isSameNumericSequence(values, SLIDE3_ARRAY) && opts.strict;
    els.slide3NoteBox.hidden = !isSlide3;

    renderSequenceBar();
    renderPathsList();
    renderGraphProperties();
    renderDpAndComparisonTab();

    if (values.length === 0) {
      els.emptyState.hidden = false;
      state.layout = Layout.computeTreeLayout(analysis.tree.root);
      renderer.setData(analysis.tree, state.layout, true);
    } else {
      els.emptyState.hidden = true;
      state.layout = Layout.computeTreeLayout(analysis.tree.root);
      renderer.setData(analysis.tree, state.layout, true);
    }

    updateAnimLabel();
  }

  function exportTextReport() {
    if (!state.analysis) {
      return;
    }
    const a = state.analysis;
    const p = a.tree.properties;
    const lines = [
      'LAPORAN ANALISIS LMIS (LARGEST MONOTONICALLY INCREASING SUBSEQUENCE)',
      'Mata Kuliah: Teori Graph (EF234304) - Tugas Praktikum 1',
      '==================================================================',
      'Urutan Input       : [' + a.values.map(formatNum).join(', ') + ']',
      'Jumlah Elemen (n)  : ' + a.values.length,
      'Aturan Kenaikan    : ' + (a.strict ? 'Strictly Increasing (<)' : 'Non-Decreasing (<=)'),
      'Mode Tree          : ' + (a.tree.meta.effectivePrunedOnly ? 'Pruned (Hanya Jalur LMIS)' : 'Full Tree'),
      '',
      'HASIL UTAMA',
      '------------------------------------------------------------------',
      'Panjang LMIS       : ' + a.tree.maxLength,
      'Total Jalur LMIS   : ' + p.totalLmisCount,
      'Verifikasi 3 Metode: Tree (' + a.tree.maxLength + ') == DP (' + a.dp.maxLength + ') == Patience O(n log n) (' + a.patience.maxLength + ')',
      '',
      'DAFTAR JALUR LMIS OPTIMAL',
      '------------------------------------------------------------------'
    ];

    if (a.tree.allLmisPaths.length === 0) {
      lines.push('(Tidak ada)');
    } else {
      for (let i = 0; i < a.tree.allLmisPaths.length; i += 1) {
        const path = a.tree.allLmisPaths[i];
        lines.push(
          (i + 1) +
            '. [' +
            path.values.map(formatNum).join(', ') +
            ']  (indeks: ' +
            path.indices.join(', ') +
            ')'
        );
      }
    }

    lines.push('');
    lines.push('PROPERTI TEORI GRAPH PADA TREE YANG DIBANGUN');
    lines.push('------------------------------------------------------------------');
    lines.push('Jumlah Vertex (v)        : ' + p.vertexCount);
    lines.push('Jumlah Edge (epsilon)    : ' + p.edgeCount);
    lines.push('Teorema 2-2 (e = v - 1)  : ' + (p.theorem22Holds ? 'Terpenuhi' : 'Tidak'));
    lines.push('Height (l_max)           : ' + p.height);
    lines.push('Pendant Vertex (d = 1)   : ' + p.pendantCount);
    lines.push('Leaf (Non-root, child=0) : ' + p.leafCount);
    lines.push('Internal Vertex          : ' + p.internalCount);
    lines.push('Total Full Tree Nodes    : ' + p.totalFullTreeNodes);

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'laporan-lmis-tree.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function clearActivePresetChips() {
    const chips = els.presetList.querySelectorAll('.chip-btn');
    for (let i = 0; i < chips.length; i += 1) {
      chips[i].classList.remove('active');
    }
  }

  // Event Bindings
  els.processBtn.addEventListener('click', function () {
    clearActivePresetChips();
    runAnalysisAndRender();
  });

  els.sequenceInput.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      clearActivePresetChips();
      runAnalysisAndRender();
    }
  });

  els.presetList.addEventListener('click', function (e) {
    const btn = e.target.closest('.chip-btn');
    if (!btn) {
      return;
    }
    const key = btn.getAttribute('data-preset');
    if (!PRESETS[key]) {
      return;
    }
    clearActivePresetChips();
    btn.classList.add('active');
    els.sequenceInput.value = PRESETS[key];
    runAnalysisAndRender();
  });

  els.randomBtn.addEventListener('click', function () {
    const n = Math.max(1, Math.min(50, parseInt(els.randCount.value, 10) || 9));
    let minVal = parseInt(els.randMin.value, 10);
    let maxVal = parseInt(els.randMax.value, 10);
    if (Number.isNaN(minVal)) minVal = 0;
    if (Number.isNaN(maxVal)) maxVal = 20;
    if (minVal > maxVal) {
      const tmp = minVal;
      minVal = maxVal;
      maxVal = tmp;
    }

    const allowDup = els.randAllowDup.checked;
    const range = maxVal - minVal + 1;
    const out = [];

    if (!allowDup && range >= n) {
      const pool = [];
      for (let v = minVal; v <= maxVal; v += 1) {
        pool.push(v);
      }
      for (let i = pool.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        const t = pool[i];
        pool[i] = pool[j];
        pool[j] = t;
      }
      for (let i = 0; i < n; i += 1) {
        out.push(pool[i]);
      }
    } else {
      for (let i = 0; i < n; i += 1) {
        out.push(minVal + Math.floor(Math.random() * range));
      }
    }

    clearActivePresetChips();
    els.sequenceInput.value = out.join(', ');
    runAnalysisAndRender();
  });

  els.fileImportInput.addEventListener('change', function (e) {
    const file = e.target.files && e.target.files[0];
    if (!file) {
      return;
    }
    const reader = new FileReader();
    reader.onload = function (ev) {
      clearActivePresetChips();
      els.sequenceInput.value = String(ev.target.result || '').trim();
      runAnalysisAndRender();
    };
    reader.readAsText(file);
    e.target.value = '';
  });

  document.querySelectorAll('input[name="strictMode"], input[name="treeMode"]').forEach(function (radio) {
    radio.addEventListener('change', runAnalysisAndRender);
  });
  els.dedupeByValueChk.addEventListener('change', runAnalysisAndRender);

  els.clearPathBtn.addEventListener('click', function () {
    selectPath(null, null);
  });

  // Tabs
  document.querySelectorAll('.tab-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const targetId = btn.getAttribute('data-tab');
      document.querySelectorAll('.tab-btn').forEach(function (b) {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      document.querySelectorAll('.tab-panel').forEach(function (panel) {
        const active = panel.id === targetId;
        panel.hidden = !active;
        panel.classList.toggle('active', active);
      });
      if (targetId === 'treeTab') {
        renderer.fitToContainer();
      }
    });
  });

  // Zoom & Animation Controls
  els.zoomInBtn.addEventListener('click', function () { renderer.zoomIn(); });
  els.zoomOutBtn.addEventListener('click', function () { renderer.zoomOut(); });
  els.zoomFitBtn.addEventListener('click', function () { renderer.fitToContainer(); });
  els.zoomResetBtn.addEventListener('click', function () { renderer.resetZoom(); });

  els.animModeSelect.addEventListener('change', function () {
    state.animMode = els.animModeSelect.value;
    if (state.animActive) {
      applyAnimStep(state.animStep);
    }
  });
  els.animPlayBtn.addEventListener('click', togglePlayAnimation);
  els.animPrevBtn.addEventListener('click', function () {
    stopAnimation(false);
    if (!state.animActive) {
      applyAnimStep(0);
    } else {
      applyAnimStep(state.animStep - 1);
    }
  });
  els.animNextBtn.addEventListener('click', function () {
    stopAnimation(false);
    if (!state.animActive) {
      applyAnimStep(0);
    } else {
      applyAnimStep(state.animStep + 1);
    }
  });
  els.animResetBtn.addEventListener('click', function () {
    stopAnimation(true);
  });
  els.animSpeedSelect.addEventListener('change', function () {
    if (state.animPlaying) {
      stopAnimation(false);
      togglePlayAnimation();
    }
  });

  // Exports
  els.exportSvgBtn.addEventListener('click', function () { renderer.exportSVG('lmis-tree.svg'); });
  els.exportPngBtn.addEventListener('click', function () { renderer.exportPNG('lmis-tree.png'); });
  els.exportTxtBtn.addEventListener('click', exportTextReport);

  // Dark/Light Mode
  els.themeToggleBtn.addEventListener('click', function () {
    const html = document.documentElement;
    const nextTheme = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', nextTheme);
    els.themeToggleLabel.textContent = nextTheme === 'dark' ? '☀️ Mode Terang' : '🌙 Mode Gelap';
    renderer.render();
  });

  // Init on load
  runAnalysisAndRender();
})();
