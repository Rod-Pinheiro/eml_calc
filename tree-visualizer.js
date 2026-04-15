class TreeVisualizer {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas?.getContext('2d');
    this.nodeRadius = 20;
    this.horizontalSpacing = 60;
    this.verticalSpacing = 50;
  }

  render(tree, options = {}) {
    if (!this.ctx) return;
    
    const { width = 800, height = 400 } = options;
    this.canvas.width = width;
    this.canvas.height = height;
    
    this.ctx.clearRect(0, 0, width, height);
    
    if (!tree) {
      this.ctx.fillStyle = '#666';
      this.ctx.font = '16px monospace';
      this.ctx.fillText('Nenhuma árvore para exibir', 20, 30);
      return;
    }

    const positions = this.calculatePositions(tree);
    this.drawTree(tree, positions);
  }

  calculatePositions(tree, x = 400, y = 30, level = 0) {
    if (!tree) return null;

    const positions = new Map();
    const nodeWidth = this.getTreeWidth(tree);

    function layout(node, x, y, level) {
      if (!node) return null;
      
      positions.set(node, { x, y });

      if (node.args || node.left) {
        const children = node.args || [node.left, node.right];
        const childCount = children.length;
        const totalWidth = (childCount - 1) * this.horizontalSpacing * (3 - level * 0.3);
        let startX = x - totalWidth / 2;

        children.forEach((child, i) => {
          const childX = startX + i * this.horizontalSpacing * (3 - level * 0.3);
          const childY = y + this.verticalSpacing;
          layout.call(this, child, childX, childY, level + 1);
        });
      }

      return positions;
    }

    layout.call(this, tree, x, y, level);
    return positions;
  }

  getTreeWidth(tree) {
    if (!tree) return 0;
    if (!tree.args && !tree.left) return 1;
    
    const children = tree.args || [tree.left, tree.right].filter(c => c);
    if (children.length === 0) return 1;
    
    let width = 0;
    children.forEach(child => {
      width += this.getTreeWidth(child);
    });
    return Math.max(1, width);
  }

  drawTree(tree, positions) {
    if (!tree || !positions) return;

    function drawEdges(node) {
      if (!node) return;
      
      const pos = positions.get(node);
      const children = node.args || (node.left ? [node.left, node.right] : []);

      children.forEach(child => {
        if (child && positions.has(child)) {
          const childPos = positions.get(child);
          
          this.ctx.strokeStyle = '#4a9';
          this.ctx.lineWidth = 2;
          this.ctx.beginPath();
          this.ctx.moveTo(pos.x, pos.y + this.nodeRadius);
          this.ctx.lineTo(childPos.x, childPos.y - this.nodeRadius);
          this.ctx.stroke();

          drawEdges.call(this, child);
        }
      });
    }

    function drawNodes(node) {
      if (!node) return;

      const pos = positions.get(node);
      
      this.ctx.beginPath();
      this.ctx.arc(pos.x, pos.y, this.nodeRadius, 0, Math.PI * 2);
      
      if (node.name === 'eml' || node.op === 'eml') {
        this.ctx.fillStyle = '#e74c3c';
      } else if (node.type === 'constant') {
        this.ctx.fillStyle = '#3498db';
      } else if (node.type === 'variable') {
        this.ctx.fillStyle = '#2ecc71';
      } else if (node.type === 'eml') {
        this.ctx.fillStyle = '#e74c3c';
      } else {
        this.ctx.fillStyle = '#9b59b6';
      }
      
      this.ctx.fill();
      this.ctx.strokeStyle = '#fff';
      this.ctx.lineWidth = 2;
      this.ctx.stroke();

      this.ctx.fillStyle = '#fff';
      this.ctx.font = 'bold 12px monospace';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';

      let label = '';
      if (node.name) label = node.name;
      else if (node.op) label = node.op;
      else if (node.type === 'constant') label = node.value;
      else if (node.type === 'variable') label = node.name || 'x';
      else label = '?';

      this.ctx.fillText(label, pos.x, pos.y);

      drawNodes.call(this, node.left);
      if (node.args) {
        node.args.forEach(arg => drawNodes.call(this, arg));
      }
      if (node.right) drawNodes.call(this, node.right);
    }

    drawEdges.call(this, tree);
    drawNodes.call(this, tree);
  }

  exportSVG() {
    if (!this.canvas) return '';
    
    const dataUrl = this.canvas.toDataURL('image/png');
    return dataUrl;
  }
}

function createDemoTree() {
  return {
    type: 'call',
    name: 'eml',
    args: [
      { type: 'call', name: 'eml', args: [
        { type: 'variable', name: 'x' },
        { type: 'constant', value: '1' }
      ]},
      { type: 'call', name: 'eml', args: [
        { type: 'constant', value: '1' },
        { type: 'call', name: 'eml', args: [
          { type: 'call', name: 'eml', args: [
            { type: 'constant', value: '1' },
            { type: 'variable', name: 'x' }
          ]},
          { type: 'constant', value: '1' }
        ]}
      ]}
    ]
  };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { TreeVisualizer, createDemoTree };
}