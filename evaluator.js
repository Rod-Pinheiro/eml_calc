const PRECEDENCE = {
  '||': 1,
  '&&': 2,
  '==': 3, '!=': 3, '<': 3, '>': 3, '<=': 3, '>=': 3,
  '+': 4, '-': 4,
  '*': 5, '/': 5, '%': 5,
  '^': 6,
  'NEG': 7,
  'FUNC': 8
};

class Tokenizer {
  constructor(input) {
    this.input = input.replace(/\s+/g, '');
    this.pos = 0;
  }

  peek() {
    return this.input[this.pos];
  }

  consume() {
    return this.input[this.pos++];
  }

  hasMore() {
    return this.pos < this.input.length;
  }

  readNumber() {
    let num = '';
    while (this.hasMore() && /[\d.]/.test(this.peek())) {
      num += this.consume();
    }
    return { type: 'NUMBER', value: parseFloat(num) };
  }

  readIdentifier() {
    let id = '';
    while (this.hasMore() && /[a-zA-Z_0-9]/.test(this.peek())) {
      id += this.consume();
    }
    const keywords = ['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'sinh', 'cosh', 'tanh', 
                      'sqrt', 'log', 'ln', 'exp', 'abs', 'floor', 'ceil', 'pow', 'PI', 'E', 'PI'];
    if (id === 'pi' || id === 'PI') return { type: 'CONSTANT', value: 'pi' };
    if (id === 'e' || id === 'E') return { type: 'CONSTANT', value: 'e' };
    if (keywords.includes(id)) return { type: 'FUNCTION', value: id };
    return { type: 'VARIABLE', value: id };
  }

  tokenize() {
    const tokens = [];
    while (this.hasMore()) {
      const ch = this.peek();
      if (/[\d.]/.test(ch)) {
        tokens.push(this.readNumber());
      } else if (/[a-zA-Z]/.test(ch)) {
        tokens.push(this.readIdentifier());
      } else if (ch === '(' || ch === ')' || ch === ',') {
        tokens.push({ type: ch });
        this.consume();
      } else if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
        tokens.push({ type: 'OPERATOR', value: ch });
        this.consume();
      } else {
        this.consume();
      }
    }
    return tokens;
  }
}

class Parser {
  constructor(tokens) {
    this.tokens = tokens;
    this.pos = 0;
  }

  peek() {
    return this.tokens[this.pos];
  }

  consume() {
    return this.tokens[this.pos++];
  }

  parse() {
    return this.parseExpression(0);
  }

  parseExpression(minPrecedence) {
    let left = this.parsePrimary();

    while (this.hasMore()) {
      const token = this.peek();
      if (!token || token.type !== 'OPERATOR') break;
      
      const prec = PRECEDENCE[token.value] || 0;
      if (prec < minPrecedence) break;

      this.consume();
      const right = this.parseExpression(prec + 1);
      left = { type: 'BINARY', op: token.value, left, right };
    }

    return left;
  }

  parsePrimary() {
    const token = this.peek();
    if (!token) return { type: 'NUMBER', value: 0 };

    if (token.type === 'NUMBER') {
      this.consume();
      return { type: 'NUMBER', value: token.value };
    }

    if (token.type === 'CONSTANT') {
      this.consume();
      return { type: 'CONSTANT', name: token.value };
    }

    if (token.type === 'VARIABLE') {
      this.consume();
      return { type: 'VARIABLE', name: token.value };
    }

    if (token.type === 'FUNCTION') {
      this.consume();
      this.consume();
      const arg = this.parseExpression(0);
      this.consume();
      return { type: 'FUNCTION', name: token.value, arg };
    }

    if (token.type === '(') {
      this.consume();
      const expr = this.parseExpression(0);
      this.consume();
      return expr;
    }

    if (token.value === '-') {
      this.consume();
      const arg = this.parseExpression(PRECEDENCE['NEG']);
      return { type: 'UNARY', op: '-', arg };
    }

    this.consume();
    return { type: 'NUMBER', value: 0 };
  }

  hasMore() {
    return this.pos < this.tokens.length;
  }
}

function parseExpression(input) {
  const tokenizer = new Tokenizer(input);
  const tokens = tokenizer.tokenize();
  const parser = new Parser(tokens);
  return parser.parse();
}

function astToEML(ast) {
  if (ast.type === 'NUMBER') {
    return { type: 'constant', value: ast.value.toString() };
  }

  if (ast.type === 'CONSTANT') {
    return { type: 'constant', value: ast.name.toLowerCase() };
  }

  if (ast.type === 'VARIABLE') {
    return { type: 'variable', name: ast.name };
  }

  if (ast.type === 'BINARY') {
    const left = astToEML(ast.left);
    const right = astToEML(ast.right);

    switch (ast.op) {
      case '+':
        return { type: 'eml', op: 'add', left, right };
      case '-':
        return { type: 'eml', op: 'sub', left, right };
      case '*':
        return { type: 'eml', op: 'mul', left, right };
      case '/':
        return { type: 'eml', op: 'div', left, right };
      case '^':
        return { type: 'eml', op: 'pow', left, right };
    }
  }

  if (ast.type === 'UNARY') {
    const arg = astToEML(ast.arg);
    if (ast.op === '-') {
      return { type: 'eml', op: 'neg', arg };
    }
  }

  if (ast.type === 'FUNCTION') {
    const arg = astToEML(ast.arg);
    const funcMap = {
      'sin': 'sin', 'cos': 'cos', 'tan': 'tan',
      'asin': 'asin', 'acos': 'acos', 'atan': 'atan',
      'sqrt': 'sqrt', 'log': 'log', 'ln': 'ln',
      'exp': 'exp', 'abs': 'abs'
    };
    return { type: 'eml', op: funcMap[ast.name] || ast.name, arg };
  }

  return { type: 'unknown' };
}

function evaluateAST(ast, vars = {}) {
  if (ast.type === 'NUMBER') return ast.value;
  if (ast.type === 'CONSTANT') {
    if (ast.name === 'e') return Math.E;
    if (ast.name === 'pi') return Math.PI;
    return 0;
  }
  if (ast.type === 'VARIABLE') return vars[ast.name] ?? 0;

  if (ast.type === 'BINARY') {
    const l = evaluateAST(ast.left, vars);
    const r = evaluateAST(ast.right, vars);
    switch (ast.op) {
      case '+': return l + r;
      case '-': return l - r;
      case '*': return l * r;
      case '/': return l / r;
      case '^': return Math.pow(l, r);
    }
  }

  if (ast.type === 'UNARY') {
    const arg = evaluateAST(ast.arg, vars);
    if (ast.op === '-') return -arg;
  }

  if (ast.type === 'FUNCTION') {
    const arg = evaluateAST(ast.arg, vars);
    switch (ast.name) {
      case 'sin': return Math.sin(arg);
      case 'cos': return Math.cos(arg);
      case 'tan': return Math.tan(arg);
      case 'asin': return Math.asin(arg);
      case 'acos': return Math.acos(arg);
      case 'atan': return Math.atan(arg);
      case 'sqrt': return Math.sqrt(arg);
      case 'log': case 'ln': return Math.log(arg);
      case 'exp': return Math.exp(arg);
      case 'abs': return Math.abs(arg);
    }
  }

  return 0;
}

function toInfix(node) {
  if (!node) return '';
  if (node.type === 'constant') return node.value;
  if (node.type === 'variable') return node.name;
  if (node.type === 'call') {
    if (node.name === 'eml') {
      return `eml(${toInfix(node.args[0])}, ${toInfix(node.args[1])})`;
    }
    if (node.args.length === 1) {
      return `${node.name}(${toInfix(node.args[0])})`;
    }
    return `${node.name}(${node.args.map(toInfix).join(', ')})`;
  }
  if (node.type === 'eml') {
    return `eml(${toInfix(node.left)}, ${toInfix(node.right)})`;
  }
  return '';
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { Tokenizer, Parser, parseExpression, astToEML, evaluateAST, toInfix };
}