const EML = {
  eml(x, y) {
    return Math.exp(x) - Math.log(y);
  }
};

const CONSTANTS = {
  '1': 1,
  'e': Math.E,
  'pi': Math.PI,
  'π': Math.PI,
  'i': { re: 0, im: 1 },
  '-1': -1,
  '0': 0,
  '2': 2
};

const EML_FUNCTIONS = {
  '1': () => 1,
  'e': () => Math.E,
  'pi': () => Math.PI,
  'π': () => Math.PI,
  'i': () => ({ re: 0, im: 1 }),
  '-1': () => -1,
  '0': () => 0,
  
  'exp': (x) => Math.exp(x),
  'exp(x)': (x) => Math.exp(x),
  
  'ln': (x) => Math.log(x),
  'ln(x)': (x) => Math.log(x),
  'log': (x) => Math.log(x),

  'neg': (x) => -x,
  '-x': (x) => -x,
  'minus(x)': (x) => -x,

  'inv': (x) => 1/x,
  '1/x': (x) => 1/x,
  'reciprocal(x)': (x) => 1/x,

  'sqrt': (x) => Math.sqrt(x),
  'sqrt(x)': (x) => Math.sqrt(x),

  'sin': (x) => Math.sin(x),
  'sin(x)': (x) => Math.sin(x),

  'cos': (x) => Math.cos(x),
  'cos(x)': (x) => Math.cos(x),

  'tan': (x) => Math.tan(x),
  'tan(x)': (x) => Math.tan(x),

  'add': (x, y) => x + y,
  'x+y': (x, y) => x + y,

  'sub': (x, y) => x - y,
  'x-y': (x, y) => x - y,

  'mul': (x, y) => x * y,
  'x*y': (x, y) => x * y,

  'div': (x, y) => x / y,
  'x/y': (x, y) => x / y,
};

function evaluateEML(expr, vars = {}) {
  if (typeof expr === 'number') return expr;
  if (typeof expr === 'string') {
    if (CONSTANTS[expr] !== undefined) return CONSTANTS[expr];
    if (vars[expr] !== undefined) return vars[expr];
    if (EML_FUNCTIONS[expr]) return EML_FUNCTIONS[expr]();
    throw new Error(`Unknown constant or function: ${expr}`);
  }
  if (typeof expr === 'function') return expr();
  return expr;
}

function evaluateEMLNode(node, vars = {}) {
  if (node.type === 'constant') {
    return CONSTANTS[node.value] ?? node.value;
  }
  if (node.type === 'variable') {
    return vars[node.name] ?? 0;
  }
  if (node.type === 'call') {
    const args = node.args.map(arg => evaluateEMLNode(arg, vars));
    if (node.name === 'eml') {
      return EML.eml(args[0], args[1]);
    }
    if (EML_FUNCTIONS[node.name]) {
      return EML_FUNCTIONS[node.name](...args);
    }
    throw new Error(`Unknown function: ${node.name}`);
  }
  return node;
}

function toEMLString(node, depth = 0) {
  if (!node) return '';
  
  if (node.type === 'constant') return node.value;
  if (node.type === 'variable') return node.name;
  
  if (node.name === 'eml') {
    return `eml(${toEMLString(node.args[0], depth + 1)}, ${toEMLString(node.args[1], depth + 1)})`;
  }
  
  if (node.args && node.args.length === 1) {
    return `${node.name}(${toEMLString(node.args[0], depth + 1)})`;
  }
  
  if (node.args && node.args.length === 2) {
    return `${node.name}(${toEMLString(node.args[0], depth + 1)}, ${toEMLString(node.args[1], depth + 1)})`;
  }
  
  return node.name || '?';
}

function getEMLTree(funcName, args = []) {
  const trees = {
    '1': { type: 'constant', value: '1' },
    'e': { type: 'constant', value: 'e' },
    'pi': { type: 'constant', value: 'π' },
    'exp': (x) => ({ type: 'call', name: 'eml', args: [x, { type: 'constant', value: '1' }] }),
    'exp(x)': (x) => ({ type: 'call', name: 'eml', args: [x, { type: 'constant', value: '1' }] }),
    'ln': (x) => ({ type: 'call', name: 'eml', args: [
      { type: 'constant', value: '1' },
      { type: 'call', name: 'eml', args: [
        { type: 'call', name: 'eml', args: [{ type: 'constant', value: '1' }, x] },
        { type: 'constant', value: '1' }
      ]}
    ]}),
    'ln(x)': (x) => ({ type: 'call', name: 'eml', args: [
      { type: 'constant', value: '1' },
      { type: 'call', name: 'eml', args: [
        { type: 'call', name: 'eml', args: [{ type: 'constant', value: '1' }, x] },
        { type: 'constant', value: '1' }
      ]}
    ]}),
    'neg': (x) => ({ type: 'call', name: 'eml', args: [
      { type: 'constant', value: '1' },
      { type: 'call', name: 'eml', args: [x, { type: 'constant', value: '1' }] }
    ]}),
    '-x': (x) => ({ type: 'call', name: 'eml', args: [
      { type: 'constant', value: '1' },
      { type: 'call', name: 'eml', args: [x, { type: 'constant', value: '1' }] }
    ]}),
    'inv': (x) => ({ type: 'call', name: 'eml', args: [
      { type: 'call', name: 'eml', args: [{ type: 'constant', value: '1' }, x] },
      { type: 'constant', value: '1' }
    ]}),
    '1/x': (x) => ({ type: 'call', name: 'eml', args: [
      { type: 'call', name: 'eml', args: [{ type: 'constant', value: '1' }, x] },
      { type: 'constant', value: '1' }
    ]}),
    'sqrt': (x) => ({ type: 'call', name: 'sqrt', args: [x] }),
    'sqrt(x)': (x) => ({ type: 'call', name: 'sqrt', args: [x] }),
    'sin': (x) => ({ type: 'call', name: 'sin', args: [x] }),
    'sin(x)': (x) => ({ type: 'call', name: 'sin', args: [x] }),
    'cos': (x) => ({ type: 'call', name: 'cos', args: [x] }),
    'cos(x)': (x) => ({ type: 'call', name: 'cos', args: [x] }),
    'tan': (x) => ({ type: 'call', name: 'tan', args: [x] }),
    'tan(x)': (x) => ({ type: 'call', name: 'tan', args: [x] }),
    'add': (x, y) => ({ type: 'call', name: 'add', args: [x, y] }),
    'x+y': (x, y) => ({ type: 'call', name: 'add', args: [x, y] }),
    'sub': (x, y) => ({ type: 'call', name: 'sub', args: [x, y] }),
    'x-y': (x, y) => ({ type: 'call', name: 'sub', args: [x, y] }),
    'mul': (x, y) => ({ type: 'call', name: 'mul', args: [x, y] }),
    'x*y': (x, y) => ({ type: 'call', name: 'mul', args: [x, y] }),
    'div': (x, y) => ({ type: 'call', name: 'div', args: [x, y] }),
    'x/y': (x, y) => ({ type: 'call', name: 'div', args: [x, y] }),
  };
  const treeFn = trees[funcName];
  if (!treeFn) return null;
  return treeFn(...args);
}

function buildDemoEMLTrees() {
  return {
    'e^x': {
      type: 'call', name: 'eml', args: [
        { type: 'variable', name: 'x' },
        { type: 'constant', value: '1' }
      ]
    },
    'ln(x)': {
      type: 'call', name: 'eml', args: [
        { type: 'constant', value: '1' },
        { type: 'call', name: 'eml', args: [
          { type: 'call', name: 'eml', args: [
            { type: 'constant', value: '1' },
            { type: 'variable', name: 'x' }
          ]},
          { type: 'constant', value: '1' }
        ]}
      ]
    },
    '-x': {
      type: 'call', name: 'eml', args: [
        { type: 'constant', value: '1' },
        { type: 'call', name: 'eml', args: [
          { type: 'variable', name: 'x' },
          { type: 'constant', value: '1' }
        ]}
      ]
    },
    '1/x': {
      type: 'call', name: 'eml', args: [
        { type: 'call', name: 'eml', args: [
          { type: 'constant', value: '1' },
          { type: 'variable', name: 'x' }
        ]},
        { type: 'constant', value: '1' }
      ]
    }
  };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { EML, CONSTANTS, EML_FUNCTIONS, evaluateEML, evaluateEMLNode, getEMLTree, toEMLString, buildDemoEMLTrees };
}