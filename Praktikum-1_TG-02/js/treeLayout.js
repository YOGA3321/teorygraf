(function (root) {
  'use strict';

  /**
   * Menghitung koordinat hierarkis top-down (tidy tree) tanpa tumpang tindih.
   * Setiap subtree mendapat interval horizontal terpisah sehingga dua simpul
   * pada level yang sama dijamin berjarak minimal (2 * nodeRadius + siblingGap).
   */
  function computeTreeLayout(rootNode, config) {
    const cfg = Object.assign(
      {
        nodeRadius: 20,
        siblingGap: 14,
        subtreeGap: 20,
        levelHeight: 92,
        paddingX: 96,
        paddingRight: 48,
        paddingY: 52
      },
      config || {}
    );

    if (!rootNode) {
      return {
        nodes: [],
        edges: [],
        width: 400,
        height: 240,
        maxLevel: 0,
        nodeRadius: cfg.nodeRadius,
        levelY: [cfg.paddingY]
      };
    }

    const diameter = cfg.nodeRadius * 2;
    const minGap = Math.max(cfg.siblingGap, 4);
    const branchGap = Math.max(cfg.subtreeGap, minGap);

    const widthMap = Object.create(null);
    let maxLevel = 0;

    function measure(node) {
      if (node.level > maxLevel) {
        maxLevel = node.level;
      }
      if (!node.children || node.children.length === 0) {
        widthMap[node.id] = diameter;
        return diameter;
      }
      let total = 0;
      for (let i = 0; i < node.children.length; i += 1) {
        const child = node.children[i];
        total += measure(child);
        if (i < node.children.length - 1) {
          const nextChild = node.children[i + 1];
          const hasSubtree =
            (child.children && child.children.length > 0) ||
            (nextChild.children && nextChild.children.length > 0);
          total += hasSubtree ? branchGap : minGap;
        }
      }
      const finalWidth = Math.max(diameter, total);
      widthMap[node.id] = finalWidth;
      return finalWidth;
    }

    const totalTreeWidth = measure(rootNode);
    const positionedNodes = [];
    const nodePosMap = Object.create(null);

    function assignCoords(node, startX) {
      const y = cfg.paddingY + node.level * cfg.levelHeight;
      let x;

      if (!node.children || node.children.length === 0) {
        x = startX + widthMap[node.id] / 2;
      } else {
        let curX = startX;
        const childCenters = [];
        for (let i = 0; i < node.children.length; i += 1) {
          const child = node.children[i];
          const childX = assignCoords(child, curX);
          childCenters.push(childX);
          curX += widthMap[child.id];
          if (i < node.children.length - 1) {
            const nextChild = node.children[i + 1];
            const hasSubtree =
              (child.children && child.children.length > 0) ||
              (nextChild.children && nextChild.children.length > 0);
            curX += hasSubtree ? branchGap : minGap;
          }
        }
        x = (childCenters[0] + childCenters[childCenters.length - 1]) / 2;
      }

      const positioned = {
        id: node.id,
        node: node,
        x: x,
        y: y,
        level: node.level
      };
      positionedNodes.push(positioned);
      nodePosMap[node.id] = positioned;
      return x;
    }

    assignCoords(rootNode, cfg.paddingX);

    // Urutkan berdasarkan id agar konsisten
    positionedNodes.sort(function (a, b) {
      return a.id - b.id;
    });

    const positionedEdges = [];
    for (let i = 0; i < positionedNodes.length; i += 1) {
      const item = positionedNodes[i];
      const n = item.node;
      if (n.parentId !== null && n.parentId !== undefined && nodePosMap[n.parentId]) {
        const parentPos = nodePosMap[n.parentId];
        positionedEdges.push({
          fromId: n.parentId,
          toId: n.id,
          x1: parentPos.x,
          y1: parentPos.y,
          x2: item.x,
          y2: item.y,
          isOptimal: n.isOptimal,
          toNode: n
        });
      }
    }

    const levelY = [];
    for (let lvl = 0; lvl <= maxLevel; lvl += 1) {
      levelY.push(cfg.paddingY + lvl * cfg.levelHeight);
    }

    const svgWidth = Math.max(460, cfg.paddingX + totalTreeWidth + cfg.paddingRight);
    const svgHeight = Math.max(240, cfg.paddingY * 2 + maxLevel * cfg.levelHeight + cfg.nodeRadius);

    return {
      nodes: positionedNodes,
      edges: positionedEdges,
      nodeMap: nodePosMap,
      width: svgWidth,
      height: svgHeight,
      maxLevel: maxLevel,
      nodeRadius: cfg.nodeRadius,
      siblingGap: minGap,
      levelY: levelY
    };
  }

  const api = {
    computeTreeLayout: computeTreeLayout
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.LMISTreeLayout = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
