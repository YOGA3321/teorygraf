(function (root) {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';

  function createSvgEl(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      const keys = Object.keys(attrs);
      for (let i = 0; i < keys.length; i += 1) {
        el.setAttribute(keys[i], String(attrs[keys[i]]));
      }
    }
    return el;
  }

  function formatNumber(val) {
    if (val === null || val === undefined) {
      return '';
    }
    if (Number.isInteger(val)) {
      return String(val);
    }
    return String(Number(val.toFixed(4)));
  }

  function arrayStartsWith(arr, prefix) {
    if (!prefix || prefix.length === 0 || arr.length > prefix.length) {
      return false;
    }
    for (let i = 0; i < arr.length; i += 1) {
      if (arr[i] !== prefix[i]) {
        return false;
      }
    }
    return true;
  }

  function isSameArray(a, b) {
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

  function getThemePalette() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (isDark) {
      return {
        bg: '#0f172a',
        guideLine: '#1e293b',
        guideText: '#94a3b8',
        edgeNormal: '#475569',
        edgeOptimal: '#10b981',
        edgeSelected: '#38bdf8',
        edgeCurrent: '#f59e0b',
        nodeBg: '#1e293b',
        nodeStroke: '#64748b',
        nodeText: '#e2e8f0',
        nodeOptBg: '#064e3b',
        nodeOptStroke: '#10b981',
        nodeOptText: '#6ee7b7',
        nodeSelBg: '#0c4a6e',
        nodeSelStroke: '#38bdf8',
        nodeSelText: '#e0f2fe',
        nodeCurBg: '#78350f',
        nodeCurStroke: '#f59e0b',
        nodeCurText: '#fef3c7',
        rootBg: '#0f172a'
      };
    }
    return {
      bg: '#ffffff',
      guideLine: '#e2e8f0',
      guideText: '#64748b',
      edgeNormal: '#94a3b8',
      edgeOptimal: '#059669',
      edgeSelected: '#0284c7',
      edgeCurrent: '#d97706',
      nodeBg: '#ffffff',
      nodeStroke: '#475569',
      nodeText: '#0f172a',
      nodeOptBg: '#ecfdf5',
      nodeOptStroke: '#059669',
      nodeOptText: '#065f46',
      nodeSelBg: '#e0f2fe',
      nodeSelStroke: '#0284c7',
      nodeSelText: '#0c4a6e',
      nodeCurBg: '#fef3c7',
      nodeCurStroke: '#d97706',
      nodeCurText: '#92400e',
      rootBg: '#ffffff'
    };
  }

  function TreeRenderer(containerEl, tooltipEl, options) {
    this.container = containerEl;
    this.tooltip = tooltipEl;
    this.options = Object.assign(
      {
        onZoomChange: null,
        onNodeClick: null
      },
      options || {}
    );

    this.svg = null;
    this.viewportGroup = null;
    this.layout = null;
    this.treeData = null;

    this.scale = 1;
    this.translateX = 0;
    this.translateY = 0;
    this.isDragging = false;
    this.dragStartX = 0;
    this.dragStartY = 0;

    this.selectedPathIndices = null;
    this.animState = {
      active: false,
      mode: 'bfs',
      step: 0
    };

    this._initSvg();
    this._bindInteractions();
  }

  TreeRenderer.prototype._initSvg = function () {
    this.container.innerHTML = '';
    const svg = createSvgEl('svg', {
      class: 'tree-svg',
      width: '100%',
      height: '100%'
    });
    const viewport = createSvgEl('g', { class: 'tree-viewport' });
    svg.appendChild(viewport);
    this.container.appendChild(svg);

    this.svg = svg;
    this.viewportGroup = viewport;
  };

  TreeRenderer.prototype._bindInteractions = function () {
    const self = this;

    this.svg.addEventListener('wheel', function (e) {
      e.preventDefault();
      const rect = self.container.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.12 : 0.89;
      self._zoomAt(mouseX, mouseY, factor);
    }, { passive: false });

    this.svg.addEventListener('mousedown', function (e) {
      if (e.button !== 0) {
        return;
      }
      self.isDragging = true;
      self.dragStartX = e.clientX - self.translateX;
      self.dragStartY = e.clientY - self.translateY;
      self.container.classList.add('is-dragging');
    });

    window.addEventListener('mousemove', function (e) {
      if (!self.isDragging) {
        return;
      }
      self.translateX = e.clientX - self.dragStartX;
      self.translateY = e.clientY - self.dragStartY;
      self._applyTransform();
    });

    window.addEventListener('mouseup', function () {
      if (self.isDragging) {
        self.isDragging = false;
        self.container.classList.remove('is-dragging');
      }
    });

    this.svg.addEventListener('mouseleave', function () {
      self._hideTooltip();
    });
  };

  TreeRenderer.prototype._zoomAt = function (cx, cy, factor) {
    const nextScale = Math.min(3.5, Math.max(0.18, this.scale * factor));
    const ratio = nextScale / this.scale;
    this.translateX = cx - (cx - this.translateX) * ratio;
    this.translateY = cy - (cy - this.translateY) * ratio;
    this.scale = nextScale;
    this._applyTransform();
  };

  TreeRenderer.prototype._applyTransform = function () {
    if (this.viewportGroup) {
      this.viewportGroup.setAttribute(
        'transform',
        'translate(' + this.translateX.toFixed(2) + ', ' + this.translateY.toFixed(2) + ') scale(' + this.scale.toFixed(4) + ')'
      );
    }
    if (typeof this.options.onZoomChange === 'function') {
      this.options.onZoomChange(this.scale);
    }
  };

  TreeRenderer.prototype.zoomIn = function () {
    const rect = this.container.getBoundingClientRect();
    this._zoomAt(rect.width / 2, rect.height / 2, 1.2);
  };

  TreeRenderer.prototype.zoomOut = function () {
    const rect = this.container.getBoundingClientRect();
    this._zoomAt(rect.width / 2, rect.height / 2, 0.83);
  };

  TreeRenderer.prototype.resetZoom = function () {
    if (!this.layout) {
      return;
    }
    const rect = this.container.getBoundingClientRect();
    this.scale = 1;
    this.translateX = Math.max(12, (rect.width - this.layout.width) / 2);
    this.translateY = 16;
    this._applyTransform();
  };

  TreeRenderer.prototype.fitToContainer = function () {
    if (!this.layout) {
      return;
    }
    const rect = this.container.getBoundingClientRect();
    const cw = Math.max(300, rect.width || 800);
    const ch = Math.max(240, rect.height || 480);
    const pad = 24;
    const scaleX = (cw - pad * 2) / this.layout.width;
    const scaleY = (ch - pad * 2) / this.layout.height;
    this.scale = Math.min(1.15, Math.max(0.2, Math.min(scaleX, scaleY)));
    this.translateX = (cw - this.layout.width * this.scale) / 2;
    this.translateY = Math.max(12, (ch - this.layout.height * this.scale) / 2);
    this._applyTransform();
  };

  TreeRenderer.prototype.setData = function (treeData, layout, autoFit) {
    this.treeData = treeData;
    this.layout = layout;
    this.render();
    if (autoFit !== false) {
      this.fitToContainer();
    }
  };

  TreeRenderer.prototype.setSelectedPath = function (pathIndices) {
    this.selectedPathIndices = Array.isArray(pathIndices) && pathIndices.length > 0 ? pathIndices.slice() : null;
    this.render();
  };

  TreeRenderer.prototype.setAnimationState = function (animState) {
    this.animState = Object.assign(
      { active: false, mode: 'bfs', step: 0 },
      animState || {}
    );
    this.render();
  };

  TreeRenderer.prototype._getNodeOrder = function (node) {
    return this.animState.mode === 'dfs' ? node.dfsOrder : node.bfsOrder;
  };

  TreeRenderer.prototype._isNodeVisible = function (node) {
    if (!this.animState.active) {
      return true;
    }
    return this._getNodeOrder(node) <= this.animState.step;
  };

  TreeRenderer.prototype._isNodeOnSelectedPath = function (node) {
    if (!this.selectedPathIndices) {
      return false;
    }
    if (node.isRoot) {
      return true;
    }
    return arrayStartsWith(node.pathIndices, this.selectedPathIndices);
  };

  TreeRenderer.prototype.render = function () {
    if (!this.layout || !this.viewportGroup) {
      return;
    }

    const palette = getThemePalette();
    const layout = this.layout;
    const self = this;

    this.viewportGroup.innerHTML = '';

    // 1. Garis panduan level dan label
    const guidesGroup = createSvgEl('g', { class: 'tree-level-guides' });
    for (let lvl = 0; lvl <= layout.maxLevel; lvl += 1) {
      const y = layout.levelY[lvl];
      const line = createSvgEl('line', {
        x1: 12,
        y1: y,
        x2: layout.width - 16,
        y2: y,
        stroke: palette.guideLine,
        'stroke-width': 1,
        'stroke-dasharray': '4 4'
      });
      guidesGroup.appendChild(line);

      const labelText = lvl === 0 ? 'Level 0 (Root)' : 'Level ' + lvl;
      const textEl = createSvgEl('text', {
        x: 16,
        y: y - 8,
        fill: palette.guideText,
        'font-size': '11',
        'font-weight': '600',
        'font-family': 'system-ui, -apple-system, sans-serif'
      });
      textEl.textContent = labelText;
      guidesGroup.appendChild(textEl);
    }
    this.viewportGroup.appendChild(guidesGroup);

    // 2. Render Edges
    const edgesGroup = createSvgEl('g', { class: 'tree-edges' });
    const hasSelection = Boolean(this.selectedPathIndices);

    for (let i = 0; i < layout.edges.length; i += 1) {
      const edge = layout.edges[i];
      const toNode = edge.toNode;
      if (!this._isNodeVisible(toNode)) {
        continue;
      }

      const isCurrent = this.animState.active && this._getNodeOrder(toNode) === this.animState.step;
      const isSelected = this._isNodeOnSelectedPath(toNode);

      let stroke = palette.edgeNormal;
      let strokeWidth = 1.6;
      let opacity = 1;

      if (isCurrent) {
        stroke = palette.edgeCurrent;
        strokeWidth = 3.2;
      } else if (hasSelection) {
        if (isSelected) {
          stroke = palette.edgeSelected;
          strokeWidth = 3.2;
        } else {
          opacity = 0.22;
        }
      } else if (edge.isOptimal) {
        stroke = palette.edgeOptimal;
        strokeWidth = 2.6;
      }

      const line = createSvgEl('line', {
        x1: edge.x1,
        y1: edge.y1,
        x2: edge.x2,
        y2: edge.y2,
        stroke: stroke,
        'stroke-width': strokeWidth,
        'stroke-linecap': 'round',
        opacity: opacity
      });
      edgesGroup.appendChild(line);
    }
    this.viewportGroup.appendChild(edgesGroup);

    // 3. Render Nodes
    const nodesGroup = createSvgEl('g', { class: 'tree-nodes' });
    const r = layout.nodeRadius;

    for (let i = 0; i < layout.nodes.length; i += 1) {
      const item = layout.nodes[i];
      const node = item.node;
      if (!this._isNodeVisible(node)) {
        continue;
      }

      const isCurrent = this.animState.active && this._getNodeOrder(node) === this.animState.step;
      const isSelected = this._isNodeOnSelectedPath(node);
      const isSelectedLeaf =
        hasSelection && !node.isRoot && isSameArray(node.pathIndices, this.selectedPathIndices);

      let fill = node.isRoot ? palette.rootBg : palette.nodeBg;
      let stroke = palette.nodeStroke;
      let textColor = palette.nodeText;
      let strokeWidth = 1.8;
      let opacity = 1;

      if (isCurrent) {
        fill = palette.nodeCurBg;
        stroke = palette.nodeCurStroke;
        textColor = palette.nodeCurText;
        strokeWidth = 3;
      } else if (hasSelection) {
        if (isSelected) {
          fill = node.isRoot ? palette.rootBg : palette.nodeSelBg;
          stroke = palette.nodeSelStroke;
          textColor = palette.nodeSelText;
          strokeWidth = isSelectedLeaf ? 3.2 : 2.6;
        } else {
          opacity = 0.24;
        }
      } else if (node.isOptimal && !node.isRoot) {
        fill = palette.nodeOptBg;
        stroke = palette.nodeOptStroke;
        textColor = palette.nodeOptText;
        strokeWidth = 2.4;
      } else if (node.isRoot && node.isOptimal) {
        stroke = palette.nodeOptStroke;
        strokeWidth = 2.4;
      }

      const g = createSvgEl('g', {
        class: 'tree-node',
        transform: 'translate(' + item.x + ', ' + item.y + ')',
        opacity: opacity,
        style: 'cursor: pointer;'
      });

      if (isCurrent || isSelectedLeaf) {
        const halo = createSvgEl('circle', {
          cx: 0,
          cy: 0,
          r: r + 5,
          fill: 'none',
          stroke: isCurrent ? palette.nodeCurStroke : palette.nodeSelStroke,
          'stroke-width': 2,
          'stroke-dasharray': '3 3',
          opacity: 0.85
        });
        g.appendChild(halo);
      }

      const circle = createSvgEl('circle', {
        cx: 0,
        cy: 0,
        r: r,
        fill: fill,
        stroke: stroke,
        'stroke-width': strokeWidth
      });
      g.appendChild(circle);

      if (!node.isRoot) {
        const label = formatNumber(node.value);
        const fontSize = label.length >= 5 ? 10 : label.length === 4 ? 11.5 : 13.5;
        const text = createSvgEl('text', {
          x: 0,
          y: 0,
          dy: '0.35em',
          'text-anchor': 'middle',
          fill: textColor,
          'font-size': fontSize,
          'font-weight': '700',
          'font-family': 'system-ui, -apple-system, sans-serif'
        });
        text.textContent = label;
        g.appendChild(text);
      }

      g.addEventListener('mouseenter', function (e) {
        self._showTooltip(e, node);
      });
      g.addEventListener('mousemove', function (e) {
        self._positionTooltip(e);
      });
      g.addEventListener('mouseleave', function () {
        self._hideTooltip();
      });
      g.addEventListener('click', function (e) {
        e.stopPropagation();
        if (typeof self.options.onNodeClick === 'function') {
          self.options.onNodeClick(node);
        }
      });

      nodesGroup.appendChild(g);
    }

    this.viewportGroup.appendChild(nodesGroup);
  };

  TreeRenderer.prototype._showTooltip = function (e, node) {
    if (!this.tooltip) {
      return;
    }
    const vertexType = node.isPendant ? 'Pendant Vertex (d = 1)' : 'Internal Vertex';
    const pathText = node.isRoot ? '(Root Virtual)' : node.pathValues.map(formatNumber).join(' → ');
    const optText = node.isRoot
      ? 'Titik awal tree (Level 0)'
      : node.isOptimal
        ? 'Berada pada jalur LMIS optimal'
        : 'Cabang non-optimal';

    const title = node.isRoot
      ? 'Root Virtual'
      : 'Nilai: ' + formatNumber(node.value) + ' (indeks a[' + node.index + '])';

    this.tooltip.innerHTML =
      '<div class="tt-title">' + title + '</div>' +
      '<div class="tt-row"><span>Level:</span><strong>' + node.level + '</strong></div>' +
      '<div class="tt-row"><span>Jalur:</span><strong>' + pathText + '</strong></div>' +
      '<div class="tt-row"><span>Derajat d(v):</span><strong>' + node.degree + '</strong></div>' +
      '<div class="tt-row"><span>Jenis:</span><strong>' + vertexType + '</strong></div>' +
      '<div class="tt-badge ' + (node.isOptimal ? 'is-opt' : 'is-norm') + '">' + optText + '</div>';

    this.tooltip.hidden = false;
    this._positionTooltip(e);
  };

  TreeRenderer.prototype._positionTooltip = function (e) {
    if (!this.tooltip || this.tooltip.hidden) {
      return;
    }
    const rect = this.container.getBoundingClientRect();
    let left = e.clientX - rect.left + 14;
    let top = e.clientY - rect.top + 14;
    const ttWidth = this.tooltip.offsetWidth || 220;
    const ttHeight = this.tooltip.offsetHeight || 130;

    if (left + ttWidth > rect.width - 10) {
      left = Math.max(8, e.clientX - rect.left - ttWidth - 12);
    }
    if (top + ttHeight > rect.height - 10) {
      top = Math.max(8, e.clientY - rect.top - ttHeight - 12);
    }

    this.tooltip.style.left = left + 'px';
    this.tooltip.style.top = top + 'px';
  };

  TreeRenderer.prototype._hideTooltip = function () {
    if (this.tooltip) {
      this.tooltip.hidden = true;
    }
  };

  TreeRenderer.prototype._buildExportSvgString = function () {
    if (!this.layout || !this.viewportGroup) {
      return '';
    }
    const palette = getThemePalette();
    const w = Math.ceil(this.layout.width);
    const h = Math.ceil(this.layout.height);

    const exportSvg = createSvgEl('svg', {
      xmlns: SVG_NS,
      width: w,
      height: h,
      viewBox: '0 0 ' + w + ' ' + h
    });

    const bgRect = createSvgEl('rect', {
      x: 0,
      y: 0,
      width: w,
      height: h,
      fill: palette.bg
    });
    exportSvg.appendChild(bgRect);

    const clonedViewport = this.viewportGroup.cloneNode(true);
    clonedViewport.removeAttribute('transform');
    exportSvg.appendChild(clonedViewport);

    const serializer = new XMLSerializer();
    return '<?xml version="1.0" encoding="UTF-8"?>\n' + serializer.serializeToString(exportSvg);
  };

  TreeRenderer.prototype.exportSVG = function (filename) {
    const svgContent = this._buildExportSvgString();
    if (!svgContent) {
      return;
    }
    const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'lmis-tree.svg';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  };

  TreeRenderer.prototype.exportPNG = function (filename) {
    if (!this.layout) {
      return;
    }
    const svgContent = this._buildExportSvgString();
    if (!svgContent) {
      return;
    }

    const w = Math.ceil(this.layout.width);
    const h = Math.ceil(this.layout.height);
    const scaleFactor = 2;
    const img = new Image();
    const svgDataUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgContent);

    img.onload = function () {
      const canvas = document.createElement('canvas');
      canvas.width = w * scaleFactor;
      canvas.height = h * scaleFactor;
      const ctx = canvas.getContext('2d');
      ctx.scale(scaleFactor, scaleFactor);
      ctx.drawImage(img, 0, 0, w, h);

      canvas.toBlob(function (pngBlob) {
        if (!pngBlob) {
          return;
        }
        const url = URL.createObjectURL(pngBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename || 'lmis-tree.png';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      }, 'image/png');
    };

    img.src = svgDataUrl;
  };

  const api = {
    TreeRenderer: TreeRenderer
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.LMISTreeRenderer = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
