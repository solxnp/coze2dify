/**
 * Deterministic Coze (扣子) Workflow JSON -> Dify 0.1.5 DSL (.yml) Converter,
 * PyYAML-Safe YAML Serializer, Pre-Import Validator, and FastAPI Plugin Bridge Generator.
 * Runs 100% client-side in the browser with zero network transmission.
 */

export const SAMPLE_COZE_WORKFLOWS = {
  ecommerceCs: {
    name: '电商售后智能客服工作流',
    description: '接收买家问题 -> 意图识别分流 -> 知识库检索政策 / 查询订单接口 -> LLM 生成答复',
    nodes: [
      {
        id: '100001',
        type: '1',
        data: {
          title: '开始',
          outputs: [
            { name: 'user_query', type: 'string', required: true },
            { name: 'order_no', type: 'string', required: false },
          ],
        },
        position: { x: 80, y: 200 },
      },
      {
        id: '100002',
        type: '22',
        data: {
          title: '售后意图分流',
          intents: [
            { id: 'refund', name: '退换货与售后政策' },
            { id: 'logistics', name: '物流与订单查询' },
          ],
          queryRef: { nodeId: '100001', name: 'user_query' },
        },
        position: { x: 340, y: 200 },
      },
      {
        id: '100003',
        type: '6',
        data: {
          title: '售后政策知识库',
          datasetName: '天猫抖店售后SOP知识库',
          queryRef: { nodeId: '100001', name: 'user_query' },
        },
        position: { x: 620, y: 100 },
      },
      {
        id: '100004',
        type: '45',
        data: {
          title: 'ERP 订单查询接口',
          method: 'GET',
          url: 'https://erp.example.com/api/orders/{{order_no}}',
        },
        position: { x: 620, y: 310 },
      },
      {
        id: '100005',
        type: '3',
        data: {
          title: '生成客服回复',
          model: 'deepseek-chat',
          systemPrompt: '你是专业电商客服，只依据检索结果客观回复，禁止乱承诺赔付。',
          userPrompt: '买家提问：{{user_query}}\n参考政策：{{100003.result}}\n订单状态：{{100004.body}}',
        },
        position: { x: 920, y: 200 },
      },
      {
        id: '100006',
        type: '2',
        data: {
          title: '结束输出',
          inputs: [{ name: 'reply', ref: { nodeId: '100005', name: 'text' } }],
        },
        position: { x: 1200, y: 200 },
      },
    ],
    edges: [
      { source: '100001', target: '100002' },
      { source: '100002', target: '100003', sourceHandle: 'refund' },
      { source: '100002', target: '100004', sourceHandle: 'logistics' },
      { source: '100003', target: '100005' },
      { source: '100004', target: '100005' },
      { source: '100005', target: '100006' },
    ],
  },
  contentAudit: {
    name: '多分支内容合规审核与插件桥接',
    description: '文本清洗 Python 代码节点 -> 条件分支 -> 字节头条搜索独占插件 -> LLM 复核 -> 输出结果',
    nodes: [
      {
        id: '200001',
        type: 'start',
        data: {
          title: '输入待审文案',
          outputs: [
            { name: 'draft_text', type: 'string', required: true },
            { name: 'channel', type: 'string', required: true },
          ],
        },
        position: { x: 60, y: 180 },
      },
      {
        id: '200002',
        type: 'code',
        data: {
          title: '敏感词与空格清洗',
          language: 'python3',
          code: 'async def main(args: Args) -> Output:\n    params = args.params\n    cleaned = str(params.get("draft_text", "")).strip()\n    return {"cleaned_text": cleaned, "char_len": len(cleaned)}',
          inputs: [{ name: 'draft_text', ref: { nodeId: '200001', name: 'draft_text' } }],
          outputs: [
            { name: 'cleaned_text', type: 'string' },
            { name: 'char_len', type: 'number' },
          ],
        },
        position: { x: 320, y: 180 },
      },
      {
        id: '200003',
        type: 'selector',
        data: {
          title: '字数超限分支',
          conditions: [
            {
              variableRef: { nodeId: '200002', name: 'char_len' },
              operator: '>',
              value: '20',
            },
          ],
        },
        position: { x: 580, y: 180 },
      },
      {
        id: '200004',
        type: 'plugin',
        data: {
          title: '头条全网热搜查重',
          pluginName: 'toutiao_search',
          apiName: 'search_news',
          provider: 'bytedance',
        },
        position: { x: 840, y: 100 },
      },
      {
        id: '200005',
        type: 'llm',
        data: {
          title: '违禁词合规复核',
          model: 'deepseek-chat',
          systemPrompt: '检查广告法绝对化用语并输出 JSON 风险等级。',
          userPrompt: '待审内容：{{200002.cleaned_text}}\n外部检索：{{200004.body}}',
        },
        position: { x: 1100, y: 180 },
      },
      {
        id: '200006',
        type: 'end',
        data: {
          title: '输出审核报告',
          inputs: [{ name: 'audit_result', ref: { nodeId: '200005', name: 'text' } }],
        },
        position: { x: 1360, y: 180 },
      },
    ],
    edges: [
      { source: '200001', target: '200002' },
      { source: '200002', target: '200003' },
      { source: '200003', target: '200004', sourceHandle: 'true' },
      { source: '200003', target: '200005', sourceHandle: 'false' },
      { source: '200004', target: '200005' },
      { source: '200005', target: '200006' },
    ],
  },
  crossborderCopy: {
    name: '跨境商品多语言卖点提炼',
    description: 'Start -> LLM 提取英文/德文卖点 -> 模板拼接 Markdown -> End（100% 自动无损直转）',
    nodes: [
      {
        id: '300001',
        type: 'start',
        data: {
          title: '输入商品参数',
          outputs: [
            { name: 'product_name', type: 'string', required: true },
            { name: 'specs', type: 'string', required: true },
          ],
        },
        position: { x: 80, y: 160 },
      },
      {
        id: '300002',
        type: 'llm',
        data: {
          title: '多语言卖点生成',
          model: 'deepseek-chat',
          systemPrompt: '你是亚马逊跨境文案专家，输出简洁高转化 5 点描述。',
          userPrompt: '商品名：{{product_name}}\n核心参数：{{specs}}',
        },
        position: { x: 360, y: 160 },
      },
      {
        id: '300003',
        type: 'text_process',
        data: {
          title: 'Markdown 格式化拼接',
          template: '# {{product_name}}\n\n{{copy_text}}',
          inputs: [
            { name: 'product_name', ref: { nodeId: '300001', name: 'product_name' } },
            { name: 'copy_text', ref: { nodeId: '300002', name: 'text' } },
          ],
        },
        position: { x: 640, y: 160 },
      },
      {
        id: '300004',
        type: 'end',
        data: {
          title: '最终文案输出',
          inputs: [{ name: 'markdown_listing', ref: { nodeId: '300003', name: 'output' } }],
        },
        position: { x: 920, y: 160 },
      },
    ],
    edges: [
      { source: '300001', target: '300002' },
      { source: '300002', target: '300003' },
      { source: '300003', target: '300004' },
    ],
  },
};

const COZE_TYPE_ALIASES = Object.assign(Object.create(null), {
  '1': 'start',
  start: 'start',
  '2': 'end',
  end: 'end',
  '3': 'llm',
  llm: 'llm',
  '4': 'plugin',
  plugin: 'plugin',
  api: 'plugin',
  '5': 'code',
  code: 'code',
  '6': 'knowledge',
  knowledge: 'knowledge',
  dataset: 'knowledge',
  '8': 'selector',
  selector: 'selector',
  if: 'selector',
  condition: 'selector',
  '12': 'database',
  database: 'database',
  sql: 'database',
  '13': 'message',
  message: 'message',
  output: 'message',
  '15': 'text_process',
  text_process: 'text_process',
  text: 'text_process',
  '18': 'variable',
  variable: 'variable',
  assigner: 'variable',
  '21': 'loop',
  loop: 'loop',
  batch: 'loop',
  '22': 'intent',
  intent: 'intent',
  question_classifier: 'intent',
  '45': 'http',
  http: 'http',
  http_request: 'http',
});

const PYTHON_KEYWORDS = new Set([
  'False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break', 'class',
  'continue', 'def', 'del', 'elif', 'else', 'except', 'finally', 'for', 'from', 'global',
  'if', 'import', 'in', 'is', 'lambda', 'nonlocal', 'not', 'or', 'pass', 'raise',
  'return', 'try', 'while', 'with', 'yield',
]);

const DIFY_HTTP_METHODS = new Set(['get', 'post', 'put', 'patch', 'delete', 'head']);

const OPERATOR_MAP = Object.assign(Object.create(null), {
  '=': 'is',
  '==': 'is',
  is: 'is',
  '!=': 'is not',
  '<>': 'is not',
  'is not': 'is not',
  'not is': 'is not',
  '>': '>',
  '>=': '≥',
  '≥': '≥',
  '<': '<',
  '<=': '≤',
  '≤': '≤',
  contains: 'contains',
  'not contains': 'not contains',
  empty: 'empty',
  'not empty': 'not empty',
  'start with': 'start with',
  'end with': 'end with',
});

// YAML 1.1 reserved scalars, numbers (incl. leading dot, hex/octal/signed/underscores/sci), ISO dates, and special punctuation
const YAML_RESERVED = /^(true|false|yes|no|y|n|on|off|null|~|=|<<|[+-]?\.inf|\.nan)$/i;
const YAML_NUMERIC_LIKE = /^[+-]?(?:\d[\d_]*(?:\.[\d_]*)?(?:[eE][+-]?\d+)?|\.\d[\d_]*(?:[eE][+-]?\d+)?|0[xX][0-9a-fA-F_]+|0[oO][0-7_]+|0[bB][01_]+)$/;
const YAML_DATE_LIKE = /^\d{4}-\d{2}-\d{2}(?:[tT\s]\d{2}:\d{2}(?::\d{2})?)?/;
const YAML_CONTROL_CHAR = /[\x00-\x08\x0b-\x1f\x7f\u0085\u2028\u2029]/;

export function sanitizeId(raw, fallback = 'node_1') {
  const cleaned = String(raw ?? '')
    .trim()
    .replace(/[^A-Za-z0-9_-]/g, '_')
    .slice(0, 48);
  return cleaned || fallback;
}

export function sanitizeVarName(raw, fallback = 'input_var') {
  const cleaned = String(raw ?? '')
    .trim()
    .replace(/[^A-Za-z0-9_]/g, '_')
    .replace(/^(\d)/, '_$1')
    .slice(0, 48);
  return cleaned || fallback;
}

function sanitizeSingleLineComment(raw, maxLen = 96) {
  return String(raw ?? '')
    .replace(/[\r\n\t\x00-\x1f\x7f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function normalizeCozeType(rawType) {
  const key = String(rawType ?? '').trim().toLowerCase();
  return Object.hasOwn(COZE_TYPE_ALIASES, key) ? COZE_TYPE_ALIASES[key] : 'unknown';
}

function formatYamlString(val) {
  const str = String(val ?? '');
  if (str === '') return "''";
  if (YAML_CONTROL_CHAR.test(str) || str.includes('\r') || str.includes('\t')) {
    return JSON.stringify(str);
  }
  const needsQuote =
    YAML_RESERVED.test(str) ||
    YAML_NUMERIC_LIKE.test(str) ||
    YAML_DATE_LIKE.test(str) ||
    str === '-' ||
    str === '?' ||
    str === ':' ||
    str === '---' ||
    str === '...' ||
    /[:#{}[\],&*!|>'"%@`?]|^\s|\s$/.test(str) ||
    /^[-?:](\s|$)/.test(str);
  if (!needsQuote) return str;
  return JSON.stringify(str);
}

function renderMultilineBlock(str, indent) {
  // Use JSON double-quoted scalar if string contains unsafe control chars or trailing newline (preserves exact round-trip)
  const normalized = str.replace(/\r\n/g, '\n');
  if (YAML_CONTROL_CHAR.test(normalized) || normalized.includes('\r') || normalized.endsWith('\n')) {
    return JSON.stringify(str);
  }
  const lines = normalized.split('\n');
  const firstNonEmpty = lines.find((l) => l.length > 0) || '';
  // Explicit indentation indicator `|2-` prevents PyYAML ParserError when first non-empty line starts with spaces
  const header = firstNonEmpty.startsWith(' ') ? '|2-' : '|-';
  return `${header}\n${lines.map((l) => `${' '.repeat(indent + 2)}${l}`).join('\n')}`;
}

export function toYaml(value, indent = 0) {
  const pad = ' '.repeat(indent);
  if (value === null || value === undefined) return 'null';
  if (typeof value === 'boolean' || typeof value === 'number') {
    return Number.isFinite(value) || typeof value === 'boolean' ? String(value) : '0';
  }
  if (typeof value === 'string') {
    if (value.includes('\n')) {
      return renderMultilineBlock(value, indent);
    }
    return formatYamlString(value);
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]';
    return value
      .map((item) => {
        if (item !== null && typeof item === 'object' && !Array.isArray(item)) {
          const entries = Object.entries(item);
          if (entries.length === 0) return `${pad}- {}`;
          const [firstKey, firstVal] = entries[0];
          const firstLine = renderKeyValue(firstKey, firstVal, indent + 2, `${pad}- `);
          const rest = entries
            .slice(1)
            .map(([k, v]) => renderKeyValue(k, v, indent + 2, `${' '.repeat(indent + 2)}`))
            .join('\n');
          return rest ? `${firstLine}\n${rest}` : firstLine;
        }
        if (Array.isArray(item)) {
          if (item.length === 0) return `${pad}- []`;
          return `${pad}-\n${toYaml(item, indent + 2)}`;
        }
        if (typeof item === 'string' && item.includes('\n')) {
          return `${pad}- ${renderMultilineBlock(item, indent)}`;
        }
        return `${pad}- ${toYaml(item, indent + 2)}`;
      })
      .join('\n');
  }
  const entries = Object.entries(value);
  if (entries.length === 0) return '{}';
  return entries.map(([k, v]) => renderKeyValue(k, v, indent, pad)).join('\n');
}

function renderKeyValue(key, val, indent, prefix) {
  const safeKey =
    /^[A-Za-z_][A-Za-z0-9_-]*$/.test(key) &&
    !YAML_RESERVED.test(key) &&
    !YAML_NUMERIC_LIKE.test(key) &&
    !YAML_DATE_LIKE.test(key)
      ? key
      : JSON.stringify(key);
  if (val !== null && typeof val === 'object') {
    if (Array.isArray(val) && val.length === 0) return `${prefix}${safeKey}: []`;
    if (!Array.isArray(val) && Object.keys(val).length === 0) return `${prefix}${safeKey}: {}`;
    return `${prefix}${safeKey}:\n${toYaml(val, indent + 2)}`;
  }
  if (typeof val === 'string' && val.includes('\n')) {
    return `${prefix}${safeKey}: ${renderMultilineBlock(val, indent)}`;
  }
  return `${prefix}${safeKey}: ${toYaml(val, indent + 2)}`;
}

function rewriteCozePromptVars(text, startNodeId, startVars, idMap, validNodeIds, undeclaredWarnings) {
  const src = String(text ?? '');
  return src.replace(/\{\{\s*([A-Za-z0-9_.-]+)\s*\}\}/g, (_full, expr) => {
    if (expr.includes('.')) {
      const [rawNode, ...rest] = expr.split('.');
      const mappedNode = idMap.get(rawNode) || sanitizeId(rawNode, '');
      const varName = sanitizeVarName(rest.join('_'), 'text');
      if (validNodeIds.has(mappedNode)) {
        return `{{#${mappedNode}.${varName}#}}`;
      }
      undeclaredWarnings.push(expr);
      return `{{#${startNodeId}.${sanitizeVarName(expr.replace(/\./g, '_'))}#}}`;
    }
    const varName = sanitizeVarName(expr, expr);
    if (!startVars.has(varName)) {
      undeclaredWarnings.push(expr);
    }
    return `{{#${startNodeId}.${varName}#}}`;
  });
}

function formatCozeHttpHeaders(rawHeaders, startNodeId, startVars, idMap, validNodeIds, undeclaredWarnings) {
  if (rawHeaders === null || rawHeaders === undefined || rawHeaders === '') return '';
  const rewrite = (val) => rewriteCozePromptVars(val, startNodeId, startVars, idMap, validNodeIds, undeclaredWarnings);
  const cleanLinePart = (val) => String(val ?? '').replace(/[\r\n]+/g, ' ').trim();
  const formatRef = (ref, fallbackVar) => {
    const refNode = idMap.get(String(ref?.nodeId ?? '')) || startNodeId;
    const refVar = sanitizeVarName(ref?.name, fallbackVar);
    return `{{#${refNode}.${refVar}#}}`;
  };
  const resolveValue = (val, fallbackVar) => {
    if (val === null || val === undefined) return '';
    if (typeof val === 'object') {
      if (val.ref && typeof val.ref === 'object') return formatRef(val.ref, fallbackVar);
      if (val.content !== undefined) return cleanLinePart(rewrite(val.content));
      if (val.value !== undefined) return resolveValue(val.value, fallbackVar);
      return cleanLinePart(rewrite(JSON.stringify(val)));
    }
    return cleanLinePart(rewrite(val));
  };

  if (typeof rawHeaders === 'string') {
    return rewrite(rawHeaders.replace(/\r\n?/g, '\n')).trim();
  }

  if (Array.isArray(rawHeaders)) {
    const lines = [];
    for (const entry of rawHeaders) {
      if (typeof entry === 'string') {
        const line = cleanLinePart(rewrite(entry));
        if (line) lines.push(line);
        continue;
      }
      if (Array.isArray(entry)) {
        const key = cleanLinePart(entry[0]);
        if (!key) continue;
        lines.push(`${key}: ${resolveValue(entry[1], key)}`);
        continue;
      }
      if (entry && typeof entry === 'object') {
        const key = cleanLinePart(entry.key ?? entry.name ?? '');
        if (!key) continue;
        let valStr = '';
        if (entry.ref && typeof entry.ref === 'object') {
          valStr = formatRef(entry.ref, key);
        } else if (entry.value !== undefined) {
          valStr = resolveValue(entry.value, key);
        } else if (entry.input !== undefined) {
          valStr = resolveValue(entry.input, key);
        }
        lines.push(`${key}: ${valStr}`);
      }
    }
    return lines.join('\n');
  }

  if (typeof rawHeaders === 'object') {
    const lines = [];
    for (const [rawKey, rawVal] of Object.entries(rawHeaders)) {
      const key = cleanLinePart(rawKey);
      if (!key) continue;
      lines.push(`${key}: ${resolveValue(rawVal, key)}`);
    }
    return lines.join('\n');
  }

  return '';
}

export function buildPythonParamBindings(inputNames) {
  if (!Array.isArray(inputNames) || inputNames.length === 0) return [];
  const usedParamNames = new Set();
  return inputNames.map((origName) => {
    let pyName = sanitizeVarName(origName, 'arg1');
    if (PYTHON_KEYWORDS.has(pyName)) pyName = `${pyName}_val`;
    let candidate = pyName;
    let suffix = 2;
    while (usedParamNames.has(candidate)) {
      candidate = `${pyName}_${suffix}`;
      suffix += 1;
    }
    usedParamNames.add(candidate);
    return { key: origName, pyName: candidate };
  });
}

export function rewriteCozePythonCode(rawCode, inputNames) {
  const normalized = String(rawCode ?? '').replace(/\r\n?/g, '\n').trim();
  const paramBindings = buildPythonParamBindings(inputNames);

  const argSig = paramBindings.map((b) => `${b.pyName}: str`).join(', ');
  if (!normalized) {
    return `def main(${argSig}) -> dict:\n    return {"result": ""}`;
  }

  const lines = normalized.split('\n');
  const defIdx = lines.findIndex((line) => /^\s*async\s+def\s+main\s*\(/.test(line));
  if (defIdx === -1) {
    return normalized;
  }

  const prefixLines = lines.slice(0, defIdx).filter((l) => !/from\s+runtime\s+import\s+Args/i.test(l));
  const bodyLines = lines.slice(defIdx + 1);

  // Detect real indentation unit of the original body (2 spaces, 4 spaces, or tab)
  const firstCodeLine = bodyLines.find((l) => l.trim().length > 0 && !l.trim().startsWith('#'));
  const indentMatch = firstCodeLine ? firstCodeLine.match(/^([ \t]+)/) : null;
  const bodyIndent = indentMatch ? indentMatch[1] : '    ';

  const paramsDictLiteral = `{${paramBindings.map((b) => `${JSON.stringify(b.key)}: ${b.pyName}`).join(', ')}}`;
  const adaptedBody = [];
  let injectedParams = false;

  for (const line of bodyLines) {
    // Replace Coze `params = args.params` cleanly instead of producing `params = params`
    if (/^[ \t]*params\s*=\s*args\.params\s*(#.*)?$/.test(line)) {
      adaptedBody.push(`${bodyIndent}params = ${paramsDictLiteral}`);
      injectedParams = true;
      continue;
    }
    // Strip Coze `: Output` type hints on return annotations if any
    adaptedBody.push(line.replace(/\bargs\.params\b/g, 'params'));
  }

  if (!injectedParams) {
    adaptedBody.unshift(`${bodyIndent}params = ${paramsDictLiteral}`);
  }

  const prefixBlock = prefixLines.length > 0 ? `${prefixLines.join('\n')}\n\n` : '';
  return `${prefixBlock}# Auto-adapted from Coze async def main(args: Args)\ndef main(${argSig}) -> dict:\n${adaptedBody.join('\n')}`;
}

function extractWorkflowGraph(parsed) {
  if (!parsed || typeof parsed !== 'object') return null;
  if (Array.isArray(parsed.nodes)) {
    return {
      name: parsed.name || parsed.title || 'Migrated Coze Workflow',
      description: parsed.description || '',
      nodes: parsed.nodes,
      edges: Array.isArray(parsed.edges) ? parsed.edges : [],
    };
  }
  for (const containerKey of ['workflow', 'canvas', 'schema', 'data']) {
    const sub = parsed[containerKey];
    if (sub && typeof sub === 'object' && Array.isArray(sub.nodes)) {
      return {
        name: parsed.name || sub.name || 'Migrated Coze Workflow',
        description: parsed.description || sub.description || '',
        nodes: sub.nodes,
        edges: Array.isArray(sub.edges) ? sub.edges : [],
      };
    }
  }
  return null;
}

export function convertCozeToDify(rawInput, options = {}) {
  const lang = options.lang === 'en' ? 'en' : 'zh';
  const mode = options.mode === 'advanced-chat' ? 'advanced-chat' : 'workflow';
  const defaultModelProvider = String(options.modelProvider || 'deepseek').trim() || 'deepseek';
  const defaultModelName = String(options.modelName || 'deepseek-chat').trim() || 'deepseek-chat';
  const overrideNodeModel = options.overrideNodeModel === true;

  let parsed;
  if (typeof rawInput === 'string') {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        ok: false,
        error: lang === 'en'
          ? 'Paste a Coze workflow JSON or click a sample workflow button above.'
          : '请先粘贴扣子（Coze）工作流 JSON，或点击上方按钮加载示例工作流。',
      };
    }
    try {
      parsed = JSON.parse(trimmed);
    } catch (err) {
      return {
        ok: false,
        error: lang === 'en' ? `Invalid JSON syntax: ${err.message}` : `JSON 语法解析失败：${err.message}`,
      };
    }
  } else {
    parsed = rawInput;
  }

  const graph = extractWorkflowGraph(parsed);
  if (!graph || graph.nodes.length === 0) {
    return {
      ok: false,
      error: lang === 'en'
        ? 'No valid "nodes" array found (supports root nodes or workflow/canvas/schema.nodes).'
        : '未在 JSON 中找到有效的 nodes 数组（支持根级 nodes 或 workflow/canvas/schema.nodes）。',
    };
  }

  const validRawNodes = graph.nodes.filter((n) => n && typeof n === 'object' && !Array.isArray(n));
  if (validRawNodes.length === 0) {
    return {
      ok: false,
      error: lang === 'en'
        ? 'All entries in "nodes" are invalid (expected objects).'
        : 'nodes 数组中的节点项均无效（需为 JSON 对象）。',
    };
  }

  const idMap = new Map();
  const uniqueIdsByIndex = [];
  const usedIds = new Set();
  const validNodeIds = new Set();
  const nodeTypeById = new Map();
  const intentHandleMapByNode = new Map();
  let startNodeId = 'start_1';
  const startVars = new Set();

  validRawNodes.forEach((n, idx) => {
    const baseId = sanitizeId(n.id, `node_${idx + 1}`);
    let uniqueId = baseId;
    let suffix = 2;
    while (usedIds.has(uniqueId)) {
      uniqueId = `${baseId}_${suffix}`;
      suffix += 1;
    }
    usedIds.add(uniqueId);
    uniqueIdsByIndex.push(uniqueId);
    const rawKey = String(n.id ?? idx);
    if (!idMap.has(rawKey)) {
      idMap.set(rawKey, uniqueId);
    }
    validNodeIds.add(uniqueId);

    if (normalizeCozeType(n.type) === 'start') {
      startNodeId = uniqueId;
      const outputs = Array.isArray(n.data?.outputs) ? n.data.outputs : [];
      outputs.forEach((o) => {
        if (o && o.name) startVars.add(sanitizeVarName(o.name));
      });
    }
  });

  const difyNodes = [];
  const reportItems = [];
  const bridgePlugins = [];
  const usedPluginNames = new Set();
  const undeclaredVarRefs = [];
  let fullAutoCount = 0;

  validRawNodes.forEach((node, idx) => {
    const cozeType = normalizeCozeType(node.type);
    const id = uniqueIdsByIndex[idx];
    const title = sanitizeSingleLineComment(node.data?.title || node.title || `${cozeType}_${idx + 1}`, 80);
    const pos = {
      x: Number.isFinite(Number(node.position?.x)) ? Number(node.position.x) : 100 + idx * 280,
      y: Number.isFinite(Number(node.position?.y)) ? Number(node.position.y) : 200,
    };

    if (cozeType === 'start') {
      fullAutoCount += 1;
      const outputs = Array.isArray(node.data?.outputs) ? node.data.outputs : [{ name: 'query', type: 'string', required: true }];
      const variables = outputs.map((o) => ({
        variable: sanitizeVarName(o?.name, 'input_1'),
        label: sanitizeSingleLineComment(o?.label || o?.name || 'Input', 48),
        type: o?.type === 'number' || o?.type === 'integer' ? 'number' : 'paragraph',
        required: o?.required !== false,
        max_length: 2048,
      }));
      difyNodes.push({ id, type: 'custom', position: pos, data: { type: 'start', title, variables } });
      nodeTypeById.set(id, 'start');
      reportItems.push({
        nodeId: id,
        title,
        cozeType,
        difyType: 'start',
        status: 'auto',
        note: lang === 'en' ? `Mapped ${variables.length} input variable(s)` : `已自动映射 ${variables.length} 个输入变量`,
      });
      return;
    }

    if (cozeType === 'end' || cozeType === 'message') {
      fullAutoCount += 1;
      const inputs = Array.isArray(node.data?.inputs) ? node.data.inputs : [];
      if (mode === 'advanced-chat') {
        const answerParts = inputs.length > 0
          ? inputs.map((inp) => {
            const refNode = idMap.get(String(inp?.ref?.nodeId ?? '')) || startNodeId;
            const refVar = sanitizeVarName(inp?.ref?.name || inp?.name, 'text');
            return `{{#${refNode}.${refVar}#}}`;
          }).join('\n')
          : rewriteCozePromptVars(node.data?.content || '{{text}}', startNodeId, startVars, idMap, validNodeIds, undeclaredVarRefs);
        difyNodes.push({ id, type: 'custom', position: pos, data: { type: 'answer', title, answer: answerParts } });
        nodeTypeById.set(id, 'answer');
        reportItems.push({
          nodeId: id,
          title,
          cozeType,
          difyType: 'answer',
          status: 'auto',
          note: lang === 'en' ? 'Mapped to Chatflow answer node' : '已按 Chatflow 模式转为直接回复节点',
        });
      } else {
        const outputs = inputs.length > 0
          ? inputs.map((inp) => ({
            variable: sanitizeVarName(inp?.name, 'output'),
            value_selector: [
              idMap.get(String(inp?.ref?.nodeId ?? '')) || startNodeId,
              sanitizeVarName(inp?.ref?.name || inp?.name, 'text'),
            ],
          }))
          : [{ variable: 'result', value_selector: [startNodeId, Array.from(startVars)[0] || 'query'] }];
        difyNodes.push({ id, type: 'custom', position: pos, data: { type: 'end', title, outputs } });
        nodeTypeById.set(id, 'end');
        reportItems.push({
          nodeId: id,
          title,
          cozeType,
          difyType: 'end',
          status: 'auto',
          note: lang === 'en' ? `Mapped ${outputs.length} terminal output(s)` : `已自动映射 ${outputs.length} 个结束输出字段`,
        });
      }
      return;
    }

    if (cozeType === 'llm') {
      fullAutoCount += 1;
      const sysPrompt = rewriteCozePromptVars(node.data?.systemPrompt || '', startNodeId, startVars, idMap, validNodeIds, undeclaredVarRefs);
      const usrPrompt = rewriteCozePromptVars(node.data?.userPrompt || '{{query}}', startNodeId, startVars, idMap, validNodeIds, undeclaredVarRefs);
      const promptTemplate = [];
      if (sysPrompt) promptTemplate.push({ role: 'system', text: sysPrompt });
      promptTemplate.push({ role: 'user', text: usrPrompt });
      const resolvedModel = overrideNodeModel ? defaultModelName : String(node.data?.model || defaultModelName);
      difyNodes.push({
        id,
        type: 'custom',
        position: pos,
        data: {
          type: 'llm',
          title,
          model: {
            provider: defaultModelProvider,
            name: resolvedModel,
            mode: 'chat',
            completion_params: { temperature: 0.3 },
          },
          prompt_template: promptTemplate,
          context: { enabled: false, variable_selector: [] },
        },
      });
      nodeTypeById.set(id, 'llm');
      reportItems.push({
        nodeId: id,
        title,
        cozeType,
        difyType: 'llm',
        status: 'auto',
        note: lang === 'en'
          ? 'Rewrote prompt variable selectors; configure your model API key in Dify Settings.'
          : '已重写提示词变量引用，导入后确认模型供应商密钥即可。',
      });
      return;
    }

    if (cozeType === 'code') {
      fullAutoCount += 1;
      const inputs = Array.isArray(node.data?.inputs) ? node.data.inputs : [];
      const langCode = String(node.data?.language || 'python3').toLowerCase().includes('js') ? 'javascript' : 'python3';
      const rawInputNames = inputs.map((inp) => String(inp?.name || 'arg1'));
      const pyBindings = langCode === 'python3' && inputs.length > 0 ? buildPythonParamBindings(rawInputNames) : null;
      const variables = inputs.map((inp, vi) => ({
        variable: pyBindings ? pyBindings[vi].pyName : sanitizeVarName(inp?.name, 'arg1'),
        value_selector: [
          idMap.get(String(inp?.ref?.nodeId ?? '')) || startNodeId,
          sanitizeVarName(inp?.ref?.name || inp?.name, 'query'),
        ],
      }));
      const outputsObj = Object.create(null);
      const rawOuts = Array.isArray(node.data?.outputs) ? node.data.outputs : [{ name: 'result', type: 'string' }];
      rawOuts.forEach((o) => {
        outputsObj[sanitizeVarName(o?.name, 'result')] = {
          type: o?.type === 'number' || o?.type === 'integer' ? 'number' : 'string',
        };
      });
      const rewrittenCode = langCode === 'python3'
        ? rewriteCozePythonCode(node.data?.code, rawInputNames)
        : String(node.data?.code || 'function main() { return { result: "" }; }');

      difyNodes.push({
        id,
        type: 'custom',
        position: pos,
        data: {
          type: 'code',
          title,
          code_language: langCode,
          variables,
          code: rewrittenCode,
          outputs: outputsObj,
        },
      });
      nodeTypeById.set(id, 'code');
      reportItems.push({
        nodeId: id,
        title,
        cozeType,
        difyType: 'code',
        status: 'auto',
        note: lang === 'en'
          ? 'Adapted Coze async def main(args) to synchronous Dify def main(...) -> dict.'
          : '已改写 Coze async main(args) 为 Dify 同步入口函数（保留原缩进与顶部 import）。',
      });
      return;
    }

    if (cozeType === 'selector') {
      fullAutoCount += 1;
      const conds = Array.isArray(node.data?.conditions) ? node.data.conditions : [];
      const mappedConds = conds.map((c, ci) => {
        const rawOp = String(c?.operator ?? 'is').trim().toLowerCase();
        return {
          id: `cond_${ci + 1}`,
          variable_selector: [
            idMap.get(String(c?.variableRef?.nodeId ?? '')) || startNodeId,
            sanitizeVarName(c?.variableRef?.name, 'query'),
          ],
          comparison_operator: Object.hasOwn(OPERATOR_MAP, rawOp) ? OPERATOR_MAP[rawOp] : 'is',
          value: String(c?.value ?? ''),
        };
      });
      difyNodes.push({
        id,
        type: 'custom',
        position: pos,
        data: {
          type: 'if-else',
          title,
          cases: [
            {
              case_id: 'true',
              logical_operator: 'and',
              conditions: mappedConds.length > 0 ? mappedConds : [{
                id: 'cond_1',
                variable_selector: [startNodeId, Array.from(startVars)[0] || 'query'],
                comparison_operator: 'not empty',
                value: '',
              }],
            },
          ],
        },
      });
      nodeTypeById.set(id, 'if-else');
      reportItems.push({
        nodeId: id,
        title,
        cozeType,
        difyType: 'if-else',
        status: 'auto',
        note: lang === 'en' ? 'Mapped conditional branches and true/false handles.' : '已自动映射条件分支与 true/false 连线。',
      });
      return;
    }

    if (cozeType === 'intent') {
      fullAutoCount += 1;
      const intents = Array.isArray(node.data?.intents) ? node.data.intents : [{ id: 'class_1', name: '默认意图' }];
      const queryRef = node.data?.queryRef;
      const handleMap = new Map();
      const usedClassIds = new Set();
      const classes = intents.map((it, i) => {
        const baseCid = sanitizeId(it?.id, `class_${i + 1}`);
        let cid = baseCid;
        let k = 2;
        while (usedClassIds.has(cid)) {
          cid = `${baseCid}_${k}`;
          k += 1;
        }
        usedClassIds.add(cid);
        if (it?.id !== undefined) handleMap.set(String(it.id), cid);
        return {
          id: cid,
          name: sanitizeSingleLineComment(it?.name || `Intent ${i + 1}`, 60),
        };
      });
      intentHandleMapByNode.set(id, handleMap);
      difyNodes.push({
        id,
        type: 'custom',
        position: pos,
        data: {
          type: 'question-classifier',
          title,
          query_variable_selector: [
            idMap.get(String(queryRef?.nodeId ?? '')) || startNodeId,
            sanitizeVarName(queryRef?.name || Array.from(startVars)[0], 'query'),
          ],
          model: { provider: defaultModelProvider, name: defaultModelName, mode: 'chat' },
          classes,
        },
      });
      nodeTypeById.set(id, 'question-classifier');
      reportItems.push({
        nodeId: id,
        title,
        cozeType,
        difyType: 'question-classifier',
        status: 'auto',
        note: lang === 'en' ? `Mapped ${classes.length} intent class branches.` : `已自动映射 ${classes.length} 个意图分类分支。`,
      });
      return;
    }

    if (cozeType === 'http') {
      fullAutoCount += 1;
      const rawMethod = String(node.data?.method || 'get').trim().toLowerCase();
      const safeMethod = DIFY_HTTP_METHODS.has(rawMethod) ? rawMethod : 'get';
      const safeUrl = rewriteCozePromptVars(
        node.data?.url || 'https://api.example.com/v1/endpoint',
        startNodeId,
        startVars,
        idMap,
        validNodeIds,
        undeclaredVarRefs
      );
      const safeHeaders = formatCozeHttpHeaders(
        node.data?.headers,
        startNodeId,
        startVars,
        idMap,
        validNodeIds,
        undeclaredVarRefs
      );
      difyNodes.push({
        id,
        type: 'custom',
        position: pos,
        data: {
          type: 'http-request',
          title,
          method: safeMethod,
          url: safeUrl,
          authorization: { type: 'no-auth' },
          headers: safeHeaders,
          params: '',
          body: { type: 'none', data: [] },
          timeout: { connect: 10, read: 30, write: 30 },
        },
      });
      nodeTypeById.set(id, 'http-request');
      reportItems.push({
        nodeId: id,
        title,
        cozeType,
        difyType: 'http-request',
        status: 'auto',
        note: lang === 'en'
          ? 'Mapped HTTP method (lowercase), URL variables, and Dify 0.1.5 body array schema.'
          : '已按 Dify 0.1.5 规范转换 HTTP 请求方法、URL 占位符与 body 数组结构。',
      });
      return;
    }

    if (cozeType === 'text_process') {
      fullAutoCount += 1;
      const inputs = Array.isArray(node.data?.inputs) ? node.data.inputs : [];
      const variables = inputs.map((inp) => ({
        variable: sanitizeVarName(inp?.name, 'arg1'),
        value_selector: [
          idMap.get(String(inp?.ref?.nodeId ?? '')) || startNodeId,
          sanitizeVarName(inp?.ref?.name || inp?.name, 'text'),
        ],
      }));
      difyNodes.push({
        id,
        type: 'custom',
        position: pos,
        data: {
          type: 'template-transform',
          title,
          variables,
          template: String(node.data?.template || '{{ arg1 }}'),
        },
      });
      nodeTypeById.set(id, 'template-transform');
      reportItems.push({
        nodeId: id,
        title,
        cozeType,
        difyType: 'template-transform',
        status: 'auto',
        note: lang === 'en' ? 'Mapped to Dify Jinja2 template-transform node.' : '已转为 Dify Jinja2 模板拼接节点。',
      });
      return;
    }

    if (cozeType === 'knowledge') {
      const queryRef = node.data?.queryRef;
      difyNodes.push({
        id,
        type: 'custom',
        position: pos,
        data: {
          type: 'knowledge-retrieval',
          title,
          query_variable_selector: [
            idMap.get(String(queryRef?.nodeId ?? '')) || startNodeId,
            sanitizeVarName(queryRef?.name || Array.from(startVars)[0], 'query'),
          ],
          dataset_ids: [],
          retrieval_mode: 'multiple',
        },
      });
      nodeTypeById.set(id, 'knowledge-retrieval');
      const dsName = sanitizeSingleLineComment(node.data?.datasetName || title, 60);
      reportItems.push({
        nodeId: id,
        title,
        cozeType,
        difyType: 'knowledge-retrieval',
        status: 'manual',
        note: lang === 'en'
          ? `[Manual Action] Preserved node topology — re-upload "${dsName}" into Dify Knowledge and bind dataset_ids.`
          : `【需人工补绑】已在画布保留知识库节点，导入 Dify 后请重新上传文档「${dsName}」并勾选对应知识库。`,
      });
      return;
    }

    if (cozeType === 'plugin' || cozeType === 'database') {
      let basePlugin = sanitizeVarName(node.data?.pluginName || node.data?.apiName || title, 'coze_plugin');
      if (PYTHON_KEYWORDS.has(basePlugin)) basePlugin = `${basePlugin}_bridge`;
      let uniquePlugin = basePlugin;
      let pIdx = 2;
      while (usedPluginNames.has(uniquePlugin)) {
        uniquePlugin = `${basePlugin}_${pIdx}`;
        pIdx += 1;
      }
      usedPluginNames.add(uniquePlugin);

      const bridgeUrl = `https://your-bridge.example.com/coze-bridge/${uniquePlugin}`;
      difyNodes.push({
        id,
        type: 'custom',
        position: pos,
        data: {
          type: 'http-request',
          title: `[Bridge] ${title}`.slice(0, 80),
          method: 'post',
          url: bridgeUrl,
          authorization: { type: 'no-auth' },
          headers: 'Content-Type: application/json',
          params: '',
          body: {
            type: 'json',
            data: [{ id: 'body_1', key: '', type: 'text', value: '{}' }],
          },
          timeout: { connect: 10, read: 30, write: 30 },
        },
      });
      nodeTypeById.set(id, 'http-request');
      bridgePlugins.push({ nodeId: id, title, pluginName: uniquePlugin, cozeType, bridgeUrl });
      reportItems.push({
        nodeId: id,
        title,
        cozeType,
        difyType: 'http-request (bridge)',
        status: 'manual',
        note: lang === 'en'
          ? `[Manual Action] Replaced proprietary Coze ${cozeType} (${uniquePlugin}) with an HTTP bridge node + FastAPI stub below.`
          : cozeType === 'database'
            ? '【需人工替换】扣子内置数据库无法直接导出，已替换为 HTTP 桥接节点，请指向自有后端 API 或 Postgres 接口。'
            : `【需人工替换】检测到扣子独占/外部插件（${uniquePlugin}），已替换为 HTTP 桥接节点并生成替代服务脚手架。`,
      });
      return;
    }

    // Loop / Variable / Unknown -> safe valid template-transform placeholder (avoids invalid IterationNodeData)
    difyNodes.push({
      id,
      type: 'custom',
      position: pos,
      data: {
        type: 'template-transform',
        title: `[Review] ${title}`.slice(0, 80),
        variables: [],
        template: `TODO: rebuild migrated Coze ${cozeType} node in Dify`,
      },
    });
    nodeTypeById.set(id, 'template-transform');
    reportItems.push({
      nodeId: id,
      title,
      cozeType,
      difyType: 'template-transform (placeholder)',
      status: 'manual',
      note: lang === 'en'
        ? `[Manual Action] Preserved topology with a valid placeholder; rebuild Coze "${cozeType}" logic inside Dify.`
        : `【需人工重建】已用合法占位节点保留上下游拓扑，避免 Dify 导入校验报错；导入后请按原扣子 ${cozeType} 逻辑补建。`,
    });
  });

  // Map edges safely with aligned sourceHandle + standard Dify edge data
  const difyEdges = [];
  graph.edges.forEach((edge, idx) => {
    if (!edge || typeof edge !== 'object') return;
    const src = idMap.get(String(edge.source ?? ''));
    const tgt = idMap.get(String(edge.target ?? ''));
    if (!src || !tgt) return;

    const srcType = nodeTypeById.get(src) || 'custom';
    const tgtType = nodeTypeById.get(tgt) || 'custom';
    let sourceHandle = String(edge.sourceHandle || 'source');

    if (srcType === 'question-classifier') {
      const hMap = intentHandleMapByNode.get(src);
      if (hMap && hMap.has(sourceHandle)) {
        sourceHandle = hMap.get(sourceHandle);
      } else if (sourceHandle !== 'source') {
        sourceHandle = sanitizeId(sourceHandle, 'class_1');
      }
    } else if (srcType === 'if-else') {
      const lower = sourceHandle.toLowerCase();
      if (['true', 'if', 'branch_0', '0', 'yes'].includes(lower)) sourceHandle = 'true';
      else if (['false', 'else', 'default', 'branch_1', '1', 'no'].includes(lower)) sourceHandle = 'false';
    }

    difyEdges.push({
      id: `${src}-${tgt}-${idx + 1}`,
      source: src,
      target: tgt,
      sourceHandle,
      targetHandle: String(edge.targetHandle || 'target'),
      type: 'custom',
      data: {
        isInIteration: false,
        sourceType: srcType,
        targetType: tgtType,
      },
    });
  });

  const dsl = {
    app: {
      description: sanitizeSingleLineComment(graph.description || 'Migrated from Coze by Coze2Dify (https://coze2dify.solxkit.com)', 200),
      icon: '🤖',
      icon_background: '#E0F2FE',
      mode,
      name: sanitizeSingleLineComment(graph.name || 'Migrated Coze Workflow', 60),
    },
    kind: 'app',
    version: '0.1.5',
    workflow: {
      features: {
        opening_statement: '',
        retriever_resource: { enabled: true },
      },
      graph: {
        edges: difyEdges,
        nodes: difyNodes,
      },
    },
  };

  const yamlText = `# Generated by Coze2Dify (https://coze2dify.solxkit.com)\n# 100% browser-local conversion — import via Dify Studio -> Import DSL file\n${toYaml(dsl)}\n`;
  const validation = validateDifyDsl(dsl, yamlText, { lang, undeclaredVarRefs });
  const totalNodes = reportItems.length;
  const autoRate = totalNodes > 0 ? Math.round((fullAutoCount / totalNodes) * 100) : 0;
  const bridgeCode = generateHttpBridgeStub(bridgePlugins, lang);

  return {
    ok: true,
    dsl,
    yamlText,
    validation,
    report: {
      workflowName: dsl.app.name,
      mode,
      totalNodes,
      autoCount: fullAutoCount,
      manualCount: totalNodes - fullAutoCount,
      autoRate,
      items: reportItems,
      bridgePlugins,
    },
    bridgeCode,
  };
}

export function validateDifyDsl(dsl, yamlText = '', opts = {}) {
  const lang = opts.lang === 'en' ? 'en' : 'zh';
  const undeclaredVarRefs = Array.isArray(opts.undeclaredVarRefs) ? opts.undeclaredVarRefs : [];
  const errors = [];
  const warnings = [];

  if (!dsl || dsl.kind !== 'app') {
    errors.push(lang === 'en' ? 'Missing top-level kind: app.' : '缺少顶层 kind: app 字段。');
  }
  if (!dsl?.app?.mode || !['workflow', 'advanced-chat'].includes(dsl.app.mode)) {
    errors.push(lang === 'en' ? 'app.mode must be workflow or advanced-chat.' : 'app.mode 必须为 workflow 或 advanced-chat。');
  }

  const nodes = dsl?.workflow?.graph?.nodes || [];
  const edges = dsl?.workflow?.graph?.edges || [];
  const nodeById = new Map();

  let hasStart = false;
  let hasTerminal = false;

  for (const n of nodes) {
    if (!n.id) errors.push(lang === 'en' ? 'Node missing id.' : '存在缺少 id 的节点。');
    if (nodeById.has(n.id)) errors.push(lang === 'en' ? `Duplicate node ID: ${n.id}` : `发现重复节点 ID：${n.id}`);
    nodeById.set(n.id, n);
    if (n.data?.type === 'start') hasStart = true;
    if (n.data?.type === 'end' || n.data?.type === 'answer') hasTerminal = true;
  }

  if (!hasStart) {
    errors.push(lang === 'en' ? 'Missing start node — Dify will reject the canvas.' : '缺少 start 开始节点，Dify 导入时会拒绝画布。');
  }
  if (!hasTerminal) {
    errors.push(lang === 'en' ? 'Missing end or answer terminal node.' : '缺少 end 或 answer 终止输出节点。');
  }

  const connected = new Set();
  for (const e of edges) {
    if (!nodeById.has(e.source) || !nodeById.has(e.target)) {
      errors.push(
        lang === 'en'
          ? `Edge ${e.id} references missing node (${e.source} -> ${e.target}).`
          : `连线 ${e.id} 引用了不存在的节点（${e.source} -> ${e.target}）。`
      );
      continue;
    }
    connected.add(e.source);
    connected.add(e.target);

    const srcNode = nodeById.get(e.source);
    if (srcNode?.data?.type === 'question-classifier') {
      const validHandles = new Set((srcNode.data.classes || []).map((c) => c.id));
      if (e.sourceHandle && !validHandles.has(e.sourceHandle)) {
        warnings.push(
          lang === 'en'
            ? `Edge ${e.id} sourceHandle "${e.sourceHandle}" does not match any intent class ID.`
            : `连线 ${e.id} 的分支句柄「${e.sourceHandle}」未匹配到意图分类 ID，请导入后核对连线。`
        );
      }
    }
  }

  if (nodes.length > 1) {
    for (const n of nodes) {
      if (!connected.has(n.id)) {
        warnings.push(
          lang === 'en'
            ? `Node "${n.data?.title || n.id}" is disconnected (no edges).`
            : `节点「${n.data?.title || n.id}」当前为孤立节点（无连线），导入 Dify 后请检查连线。`
        );
      }
    }
  }

  if (undeclaredVarRefs.length > 0) {
    const uniq = Array.from(new Set(undeclaredVarRefs)).slice(0, 6);
    warnings.push(
      lang === 'en'
        ? `Unresolved variable reference(s) defaulted to start node: ${uniq.join(', ')}`
        : `以下变量未在 Start 节点声明（已兜底映射至开始节点，请核对）：${uniq.join('、')}`
    );
  }

  const score = Math.max(0, 100 - errors.length * 30 - warnings.length * 8);
  return {
    passed: errors.length === 0,
    score,
    errors,
    warnings,
  };
}

export function generateHttpBridgeStub(bridgePlugins = [], lang = 'zh') {
  if (!Array.isArray(bridgePlugins) || bridgePlugins.length === 0) {
    return lang === 'en'
      ? '# No Coze-exclusive plugins or built-in databases detected — no HTTP bridge service needed.\n'
      : '# 本工作流未包含扣子独占插件或内置数据库节点，无需额外编写 HTTP 桥接服务。\n';
  }
  const usedNames = new Set();
  const routes = bridgePlugins.map((p) => {
    const safeTitle = sanitizeSingleLineComment(p?.title, 80);
    const safeType = sanitizeSingleLineComment(p?.cozeType, 24);
    const safeNodeId = sanitizeId(p?.nodeId, 'node');
    let baseName = sanitizeVarName(p?.pluginName, 'coze_plugin');
    if (PYTHON_KEYWORDS.has(baseName)) baseName = `${baseName}_bridge`;
    let safePlugin = baseName;
    let suffix = 2;
    while (usedNames.has(safePlugin)) {
      safePlugin = `${baseName}_${suffix}`;
      suffix += 1;
    }
    usedNames.add(safePlugin);
    return `@app.post("/coze-bridge/${safePlugin}")
async def bridge_${safePlugin}(payload: dict):
    # Replace Coze ${safeType} ${JSON.stringify(safeTitle)} (node ${safeNodeId}) with your own open API call
    return {"status": "ok", "plugin": ${JSON.stringify(safePlugin)}, "echo": payload}
`;
  }).join('\n');

  return `# FastAPI HTTP Bridge Stub for Coze-Exclusive Plugins -> Dify HTTP Request Node
# Install & run: pip install fastapi uvicorn && uvicorn coze_plugin_bridge:app --host 0.0.0.0 --port 8088
from fastapi import FastAPI

app = FastAPI(title="Coze2Dify Plugin Bridge")

${routes}`;
}

export function escapeCsvCell(val) {
  let str = String(val ?? '');
  if (/^\s*[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function generateMigrationCsv(report) {
  const rows = [['Node ID', 'Node Title', 'Coze Type', 'Dify Type', 'Conversion Status', 'Action Note']];
  for (const item of report?.items || []) {
    rows.push([
      item.nodeId,
      item.title,
      item.cozeType,
      item.difyType,
      item.status === 'auto' ? 'Auto-Converted' : 'Manual Action Needed',
      item.note,
    ]);
  }
  return `\uFEFF${rows.map((r) => r.map(escapeCsvCell).join(',')).join('\r\n')}\r\n`;
}

export function generateChecklistMd(result, lang = 'zh') {
  const r = result.report;
  const manualList = r.items.filter((i) => i.status !== 'auto');
  if (lang === 'en') {
    const manualBlock = manualList.length > 0
      ? manualList.map((i, idx) => `${idx + 1}. **${i.title}** (\`${i.nodeId}\`, ${i.cozeType} -> ${i.difyType}): ${i.note}`).join('\n')
      : 'No mandatory manual replacements; configure your LLM API key in Dify and run a test.';
    return `# Coze to Dify Migration Launch Checklist

- Workflow Name: ${r.workflowName}
- Target Mode: ${r.mode}
- Auto-Converted Rate: ${r.autoRate}% (${r.autoCount}/${r.totalNodes} nodes)
- Pre-Import DSL Check Score: ${result.validation.score}/100 (${result.validation.passed ? 'PASS' : 'NEEDS FIXES'})

## Remaining Manual Action Items
${manualBlock}

## Dify Import Steps
1. Open Dify Studio -> click **Import DSL file** and upload the downloaded \`.yml\`.
2. Configure your LLM provider API key (DeepSeek / OpenAI / Anthropic / Tongyi) in Dify Settings.
3. Re-bind any Knowledge Retrieval datasets and point HTTP bridge nodes to your FastAPI service (\`uvicorn coze_plugin_bridge:app\`).
4. Click **Preview & Run** in Dify Studio to verify end-to-end outputs.
`;
  }
  const manualBlock = manualList.length > 0
    ? manualList.map((i, idx) => `${idx + 1}. **${i.title}** (\`${i.nodeId}\`, ${i.cozeType} -> ${i.difyType}): ${i.note}`).join('\n')
    : '无强制人工替换项，导入后配置模型 API Key 即可测试运行。';
  return `# 扣子 (Coze) 迁移 Dify 上线核对清单

- 工作流名称：${r.workflowName}
- 目标模式：${r.mode}
- 自动直转率：${r.autoRate}%（${r.autoCount}/${r.totalNodes} 个节点自动完成）
- 导入前 DSL 体检分：${result.validation.score}/100（${result.validation.passed ? '通过' : '需修复'}）

## 需人工补齐的 20% 节点清单
${manualBlock}

## Dify 导入步骤
1. 登录您的 Dify 工作台（自部署或 Dify Cloud）-> 点击「工作室」->「导入 DSL 文件」。
2. 上传本工具下载的 \`.yml\` 文件。
3. 在每个 LLM / 意图识别节点中确认已配置您的模型 API Key（如 DeepSeek / 通义千问 / OpenAI）。
4. 按上方清单补绑知识库或替换为您的 HTTP 桥接地址（\`uvicorn coze_plugin_bridge:app\`），点击「预览运行」验证全链路输出。
`;
}
