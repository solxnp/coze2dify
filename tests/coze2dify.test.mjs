import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  SAMPLE_COZE_WORKFLOWS,
  convertCozeToDify,
  escapeCsvCell,
  generateChecklistMd,
  generateHttpBridgeStub,
  generateMigrationCsv,
  rewriteCozePythonCode,
  toYaml,
  validateDifyDsl,
} from '../assets/js/coze-to-dify.js';
import { comparePlatforms, parseParams, serializeParams } from '../assets/js/pricing-engine.js';
import { renderCostChartSvg } from '../assets/js/charts.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pricing = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/pricing.json'), 'utf8'));

test('convertCozeToDify converts all 3 sample workflows accurately in workflow & chatflow modes (zh & en)', () => {
  const r1 = convertCozeToDify(SAMPLE_COZE_WORKFLOWS.ecommerceCs, { mode: 'workflow', modelProvider: 'deepseek', modelName: 'deepseek-chat', lang: 'zh' });
  assert.equal(r1.ok, true);
  assert.equal(r1.validation.passed, true);
  assert.equal(r1.report.totalNodes, 6);
  assert.equal(r1.report.manualCount, 1);
  assert.ok(r1.yamlText.includes('kind: app'));
  assert.ok(r1.yamlText.includes('type: question-classifier'));
  assert.ok(r1.yamlText.includes('{{#100001.user_query#}}'));
  assert.ok(r1.yamlText.includes('{{#100003.result#}}'));

  const r2 = convertCozeToDify(SAMPLE_COZE_WORKFLOWS.contentAudit, { mode: 'advanced-chat', lang: 'en' });
  assert.equal(r2.ok, true);
  assert.equal(r2.validation.passed, true);
  assert.equal(r2.dsl.app.mode, 'advanced-chat');
  assert.ok(r2.dsl.workflow.graph.nodes.some((n) => n.data.type === 'answer'));
  assert.equal(r2.report.bridgePlugins.length, 1);
  assert.ok(r2.bridgeCode.includes('@app.post("/coze-bridge/toutiao_search")'));
  assert.ok(r2.bridgeCode.includes('uvicorn coze_plugin_bridge:app'));
  assert.ok(r2.report.items.every((it) => !/[\u4e00-\u9fff]/.test(it.note)), 'English mode report notes must not contain Chinese');

  const r3 = convertCozeToDify(SAMPLE_COZE_WORKFLOWS.crossborderCopy, { mode: 'workflow' });
  assert.equal(r3.ok, true);
  assert.equal(r3.report.autoRate, 100);
  assert.equal(r3.validation.passed, true);
});

test('R1 P0-1 regression: rewriteCozePythonCode preserves indentation, leading imports, 2-space indent, and Python keywords (verified with python3 ast.parse)', () => {
  const sample2Code = convertCozeToDify(SAMPLE_COZE_WORKFLOWS.contentAudit).dsl.workflow.graph.nodes.find((n) => n.data.type === 'code').data.code;
  const withImportAndKeyword = rewriteCozePythonCode(
    'import json\nfrom runtime import Args\n\nasync def main(args: Args) -> Output:\n  raw = args.params.get("from", "")\n  return {"out": json.dumps(raw)}',
    ['from', 'class', 'from']
  );
  assert.ok(withImportAndKeyword.startsWith('import json'));
  assert.ok(!/^\s*async\s+def\s+main/m.test(withImportAndKeyword));
  assert.ok(withImportAndKeyword.includes('def main(from_val: str, class_val: str, from_val_2: str) -> dict:'));

  // Validate syntax of BOTH generated Python scripts using real python3 ast.parse
  for (const pySrc of [sample2Code, withImportAndKeyword]) {
    execFileSync('python3', ['-c', 'import ast, sys; ast.parse(sys.stdin.read())'], { input: pySrc, encoding: 'utf8' });
  }
});

test('R1 P0-2 regression: generateHttpBridgeStub blocks newline code injection and deduplicates plugin routes', () => {
  const evilWf = {
    name: 'Bridge Injection Test',
    nodes: [
      { id: '1', type: 'start', data: { outputs: [{ name: 'q' }] } },
      { id: '2', type: 'plugin', data: { title: 'x\n    __import__("os").system("echo PWN") #', pluginName: 'dup_plug' } },
      { id: '3', type: 'plugin', data: { title: 'Second Plugin', pluginName: 'dup_plug' } },
      { id: '4', type: 'end', data: { inputs: [{ name: 'out', ref: { nodeId: '1', name: 'q' } }] } },
    ],
    edges: [{ source: '1', target: '2' }, { source: '2', target: '3' }, { source: '3', target: '4' }],
  };
  const res = convertCozeToDify(evilWf);
  assert.equal(res.ok, true);
  assert.equal(res.report.bridgePlugins.length, 2);
  assert.notEqual(res.report.bridgePlugins[0].pluginName, res.report.bridgePlugins[1].pluginName);
  assert.ok(!res.bridgeCode.includes('\n    __import__'));
  // Must parse cleanly as valid Python with 2 distinct FastAPI routes
  execFileSync('python3', ['-c', 'import ast, sys; tree = ast.parse(sys.stdin.read()); fns = [n.name for n in tree.body if isinstance(n, ast.AsyncFunctionDef)]; assert len(fns) == 2 and len(set(fns)) == 2'], {
    input: res.bridgeCode,
    encoding: 'utf8',
  });
  // R2 P1-2 regression: direct generateHttpBridgeStub call sanitizes malicious pluginName & deduplicates
  const directEvil = generateHttpBridgeStub([
    { nodeId: 'n1', title: 'evil', cozeType: 'plugin', pluginName: 'x")\nimport os; os.system("id")\n#(' },
    { nodeId: 'n2', title: 'dup', cozeType: 'plugin', pluginName: 'from' },
    { nodeId: 'n3', title: 'dup2', cozeType: 'plugin', pluginName: 'from' },
  ]);
  execFileSync('python3', ['-c', 'import ast, sys; tree = ast.parse(sys.stdin.read()); fns = [n.name for n in tree.body if isinstance(n, ast.AsyncFunctionDef)]; assert len(fns) == 3 and len(set(fns)) == 3'], {
    input: directEvil,
    encoding: 'utf8',
  });
  assert.ok(generateHttpBridgeStub([], 'en').includes('No Coze-exclusive plugins'));
});

test('R1 P0-3 & R2 P0-1 regression: toYaml handles =, <<, .5, date keys, trailing newlines, leading-space multiline, and array multiline (verified with PyYAML)', () => {
  const tricky = {
    boolLike: 'yes',
    shortBool: 'y',
    colonText: 'hello: world # comment',
    multiline: 'line1\nline2',
    trailingNl: 'a\nb\n',
    indentedMultiline: '  indented\nnormal',
    bareCr: 'a\rb',
    loneDash: '-',
    eqSign: '=',
    mergeSign: '<<',
    dotFloat: '.5',
    isoDate: '2026-12-31',
    '2026-12-31': 'date-key-val',
    signedNum: '+123',
    hexNum: '0x10',
    underscoreNum: '1_000',
    nestedArr: [['a', 'b'], ['c']],
    multiArr: ['  indented\nnormal'],
  };
  const y = toYaml(tricky);
  assert.ok(y.includes('boolLike: "yes"'));
  assert.ok(y.includes('isoDate: "2026-12-31"'));
  assert.ok(y.includes('eqSign: "="'));
  assert.ok(y.includes('mergeSign: "<<"'));
  assert.ok(y.includes('indentedMultiline: |2-'));

  // Verify exact round-trip via Python PyYAML
  const pyCheck = `
import sys
try:
    import yaml
except ImportError:
    sys.exit(0)
data = yaml.safe_load(sys.stdin.read())
assert data["isoDate"] == "2026-12-31" and isinstance(data["isoDate"], str), data["isoDate"]
assert data["2026-12-31"] == "date-key-val"
assert data["eqSign"] == "="
assert data["mergeSign"] == "<<"
assert data["dotFloat"] == ".5" and isinstance(data["dotFloat"], str)
assert data["trailingNl"] == "a\\nb\\n"
assert data["signedNum"] == "+123" and isinstance(data["signedNum"], str)
assert data["hexNum"] == "0x10" and isinstance(data["hexNum"], str)
assert data["loneDash"] == "-"
assert data["indentedMultiline"] == "  indented\\nnormal"
assert data["multiArr"] == ["  indented\\nnormal"], repr(data["multiArr"])
assert data["nestedArr"] == [["a", "b"], ["c"]]
`;
  execFileSync('python3', ['-c', pyCheck], { input: y, encoding: 'utf8' });
});

test('R1 P0-4 & P1-1/P1-2 regression: Dify 0.1.5 schema compliance (is not, lowercase HTTP, body.data array, loop fallback, intent handles, null node safety)', () => {
  const wf = {
    name: 'Schema Edge Cases',
    nodes: [
      null,
      { id: 's1', type: 'start', data: { outputs: [{ name: 'q' }] } },
      { id: 'if1', type: 'selector', data: { conditions: [{ variableRef: { nodeId: 's1', name: 'q' }, operator: '!=', value: 'x' }] } },
      { id: 'in1', type: 'intent', data: { intents: [{ id: 'intent:refund', name: 'Refund' }], queryRef: { nodeId: 's1', name: 'q' } } },
      { id: 'h1', type: 'http', data: { method: 'POST', url: 'https://api.example.com/{{q}}' } },
      { id: 'lp1', type: 'loop', data: { title: 'Batch Loop' } },
      { id: 'e1', type: 'end', data: { inputs: [{ name: 'out', ref: { nodeId: 's1', name: 'q' } }] } },
    ],
    edges: [
      null,
      { source: 's1', target: 'if1' },
      { source: 'if1', target: 'in1', sourceHandle: 'branch_0' },
      { source: 'if1', target: 'e1', sourceHandle: 'else' },
      { source: 'in1', target: 'h1', sourceHandle: 'intent:refund' },
      { source: 'h1', target: 'lp1' },
      { source: 'lp1', target: 'e1' },
    ],
  };
  const res = convertCozeToDify(wf);
  assert.equal(res.ok, true);
  assert.equal(res.validation.passed, true);

  const ifNode = res.dsl.workflow.graph.nodes.find((n) => n.id === 'if1');
  assert.equal(ifNode.data.cases[0].conditions[0].comparison_operator, 'is not');

  const httpNode = res.dsl.workflow.graph.nodes.find((n) => n.id === 'h1');
  assert.equal(httpNode.data.method, 'post');
  assert.ok(Array.isArray(httpNode.data.body.data));

  const loopNode = res.dsl.workflow.graph.nodes.find((n) => n.id === 'lp1');
  assert.equal(loopNode.data.type, 'template-transform');

  const intentEdge = res.dsl.workflow.graph.edges.find((e) => e.source === 'in1');
  assert.equal(intentEdge.sourceHandle, 'intent_refund');
  assert.equal(intentEdge.data.sourceType, 'question-classifier');

  const ifTrueEdge = res.dsl.workflow.graph.edges.find((e) => e.source === 'if1' && e.target === 'in1');
  const ifFalseEdge = res.dsl.workflow.graph.edges.find((e) => e.source === 'if1' && e.target === 'e1');
  assert.equal(ifTrueEdge.sourceHandle, 'true');
  assert.equal(ifFalseEdge.sourceHandle, 'false');

  // R2 P1-1 regression: Code node data.variables[].variable must match renamed Python keyword arg `from_val`
  const kwCodeWf = convertCozeToDify({
    name: 'Keyword Code Node',
    nodes: [
      { id: 's1', type: 'start', data: { outputs: [{ name: 'from' }] } },
      {
        id: 'c1',
        type: 'code',
        data: {
          language: 'python3',
          code: 'async def main(args: Args) -> Output:\n    return {"v": args.params.get("from", "")}',
          inputs: [{ name: 'from', ref: { nodeId: 's1', name: 'from' } }],
          outputs: [{ name: 'v', type: 'string' }],
        },
      },
      { id: 'e1', type: 'end', data: { inputs: [{ name: 'out', ref: { nodeId: 'c1', name: 'v' } }] } },
    ],
    edges: [{ source: 's1', target: 'c1' }, { source: 'c1', target: 'e1' }],
  });
  const kwCodeNode = kwCodeWf.dsl.workflow.graph.nodes.find((n) => n.id === 'c1');
  assert.equal(kwCodeNode.data.variables[0].variable, 'from_val');
  assert.ok(kwCodeNode.data.code.includes('def main(from_val: str) -> dict:'));

  // Verify full workflow YAML parses cleanly in PyYAML
  execFileSync('python3', ['-c', 'import sys\ntry:\n import yaml\nexcept ImportError:\n sys.exit(0)\nd = yaml.safe_load(sys.stdin.read())\nassert d["kind"] == "app"'], {
    input: res.yamlText,
    encoding: 'utf8',
  });
});

test('convertCozeToDify handles invalid JSON, empty inputs, nested containers, and duplicate node IDs safely', () => {
  assert.equal(convertCozeToDify('').ok, false);
  assert.equal(convertCozeToDify('{broken').ok, false);
  assert.equal(convertCozeToDify({ foo: 'bar' }).ok, false);
  assert.equal(convertCozeToDify({ nodes: [null] }).ok, false);

  const nested = convertCozeToDify({
    workflow: {
      name: 'Nested Studio Export',
      nodes: [
        { id: 'n1', type: 'start', data: { outputs: [{ name: 'q' }] } },
        { id: 'n1', type: 'end', data: { inputs: [{ name: 'out', ref: { nodeId: 'n1', name: 'q' } }] } },
      ],
      edges: [{ source: 'n1', target: 'n1' }],
    },
  });
  assert.equal(nested.ok, true);
  const ids = nested.dsl.workflow.graph.nodes.map((n) => n.id);
  assert.equal(new Set(ids).size, 2);
});

test('validateDifyDsl catches missing start/end nodes and dangling edges', () => {
  const bad = validateDifyDsl({
    kind: 'app',
    app: { mode: 'workflow' },
    workflow: {
      graph: {
        nodes: [{ id: 'a', data: { type: 'llm', title: 'Only LLM' } }],
        edges: [{ id: 'e1', source: 'a', target: 'missing' }],
      },
    },
  });
  assert.equal(bad.passed, false);
  assert.ok(bad.errors.some((e) => e.includes('start')));
  assert.ok(bad.errors.some((e) => e.includes('end')));
  assert.ok(bad.errors.some((e) => e.includes('不存在的节点')));
});

test('R1 P1-5 regression: Pricing engine handles case-insensitive cur, empty params, NaN clamping, privateOnly, and SVG chart', () => {
  assert.deepEqual(parseParams('?wf=&runs=&cur=usd&priv=1'), {
    workflows: 5,
    monthlyRuns: 20000,
    currency: 'USD',
    privateOnly: true,
  });

  const res = comparePlatforms(pricing, { workflows: NaN, monthlyRuns: -100, currency: 'USD', privateOnly: true });
  assert.equal(res.inputs.workflows, 5);
  assert.equal(res.inputs.monthlyRuns, 1000);
  assert.ok(res.results.every((r) => r.supportsPrivateData));
  for (let i = 1; i < res.results.length; i += 1) {
    assert.ok(res.results[i].total12m >= res.results[i - 1].total12m);
  }

  const qs = serializeParams({ workflows: 12, monthlyRuns: 50000, currency: 'USD', privateOnly: true });
  assert.deepEqual(parseParams(`?${qs}`), { workflows: 12, monthlyRuns: 50000, currency: 'USD', privateOnly: true });

  const svgZh = renderCostChartSvg(res.results, 'zh');
  assert.ok(svgZh.includes('/ 年'));
  const svgEn = renderCostChartSvg(res.results, 'en');
  assert.ok(svgEn.includes('/ 12m'));
});

test('CSV and Markdown exports neutralize formula injection (incl. leading spaces) and support bilingual checklists', () => {
  assert.equal(escapeCsvCell('=1+1'), '\'=1+1');
  assert.equal(escapeCsvCell('  =CMD("x")'), `"'  =CMD(""x"")"`);
  const r = convertCozeToDify(SAMPLE_COZE_WORKFLOWS.contentAudit, { lang: 'en' });
  const csv = generateMigrationCsv(r.report);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('Manual Action Needed'));
  const mdEn = generateChecklistMd(r, 'en');
  assert.ok(mdEn.includes('Coze to Dify Migration Launch Checklist'));
  assert.ok(mdEn.includes('Remaining Manual Action Items'));
  assert.ok(!mdEn.includes('需人工补齐') && !mdEn.includes('工作流名称'));
});

test('Built static pages pass CSP, canonical URL (/en/), hreflang, zero inline script, and clean English page checks', () => {
  const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
  const pages = [
    'index.html',
    'en/index.html',
    'methodology.html',
    'disclosure.html',
    'migrate/coze-to-dify.html',
    'migrate/coze-plugins-bridge.html',
    'migrate/coze-code-node.html',
    'compare/dify-vs-fastgpt-vs-n8n.html',
  ];
  for (const p of pages) {
    const html = fs.readFileSync(path.join(ROOT, p), 'utf8');
    assert.ok(html.includes("default-src 'self'"), `${p} missing CSP`);
    assert.ok(html.includes('rel="canonical"'), `${p} missing canonical`);
    assert.ok(html.includes('https://static.cloudflareinsights.com/beacon.min.js'), `${p} missing Cloudflare Web Analytics beacon`);
    assert.ok(!/<script(?![^>]*(?:src=|application\/ld\+json))[^>]*>/i.test(html), `${p} contains inline script`);
    const expected = p === 'index.html'
      ? 'https://coze2dify.solxkit.com/'
      : p === 'en/index.html'
        ? 'https://coze2dify.solxkit.com/en/'
        : `https://coze2dify.solxkit.com/${p}`;
    assert.ok(sitemap.includes(`<loc>${expected}</loc>`), `sitemap missing ${expected}`);
  }
  const enHtml = fs.readFileSync(path.join(ROOT, 'en/index.html'), 'utf8');
  assert.ok(enHtml.includes('hreflang="en"'));
  assert.ok(!enHtml.includes('通义千问'));
  assert.ok(!enHtml.includes('人民币'));
});

test('Audit P1-1 regression: prototype chain keys (constructor / toString / __proto__) do not pollute type aliases, operators, or code outputs', () => {
  const wf = {
    name: 'Prototype Safety Test',
    nodes: [
      { id: 's1', type: 'start', data: { outputs: [{ name: 'q' }] } },
      { id: 'u1', type: 'constructor', data: { title: 'Constructor Type Node' } },
      { id: 'u2', type: 'toString', data: { title: 'ToString Type Node' } },
      {
        id: 'if1',
        type: 'selector',
        data: {
          conditions: [
            { variableRef: { nodeId: 's1', name: 'q' }, operator: 'constructor', value: 'x' },
            { variableRef: { nodeId: 's1', name: 'q' }, operator: '__proto__', value: 'y' },
          ],
        },
      },
      {
        id: 'c1',
        type: 'code',
        data: {
          language: 'python3',
          code: 'async def main(args: Args) -> Output:\n    return {"__proto__": "safe"}',
          inputs: [],
          outputs: [{ name: '__proto__', type: 'string' }],
        },
      },
      { id: 'e1', type: 'end', data: { inputs: [{ name: 'out', ref: { nodeId: 'c1', name: '__proto__' } }] } },
    ],
    edges: [
      { source: 's1', target: 'u1' },
      { source: 'u1', target: 'u2' },
      { source: 'u2', target: 'if1' },
      { source: 'if1', target: 'c1', sourceHandle: 'true' },
      { source: 'c1', target: 'e1' },
    ],
  };

  const res = convertCozeToDify(wf);
  assert.equal(res.ok, true);
  assert.equal(res.validation.passed, true);

  const u1 = res.dsl.workflow.graph.nodes.find((n) => n.id === 'u1');
  const u2 = res.dsl.workflow.graph.nodes.find((n) => n.id === 'u2');
  assert.equal(u1.data.type, 'template-transform');
  assert.ok(!u1.data.template.includes('function Object'));
  assert.ok(u1.data.template.includes('unknown'));
  assert.equal(u2.data.type, 'template-transform');
  assert.ok(u2.data.template.includes('unknown'));

  const ifNode = res.dsl.workflow.graph.nodes.find((n) => n.id === 'if1');
  assert.equal(ifNode.data.cases[0].conditions[0].comparison_operator, 'is');
  assert.equal(ifNode.data.cases[0].conditions[1].comparison_operator, 'is');

  const codeNode = res.dsl.workflow.graph.nodes.find((n) => n.id === 'c1');
  assert.equal(Object.hasOwn(codeNode.data.outputs, '__proto__'), true);
  assert.deepEqual(codeNode.data.outputs['__proto__'], { type: 'string' });
  assert.ok(res.yamlText.includes('__proto__:'));

  // Verify PyYAML parses clean string comparison_operator and __proto__ output key
  execFileSync(
    'python3',
    [
      '-c',
      'import sys\ntry:\n import yaml\nexcept ImportError:\n sys.exit(0)\nd = yaml.safe_load(sys.stdin.read())\nnodes = {n["id"]: n["data"] for n in d["workflow"]["graph"]["nodes"]}\nassert nodes["if1"]["cases"][0]["conditions"][0]["comparison_operator"] == "is"\nassert "__proto__" in nodes["c1"]["outputs"]',
    ],
    { input: res.yamlText, encoding: 'utf8' }
  );
});

test('Audit P1-2 regression: 0-input Python code node generates def main() -> dict: and params = {} (executable with 0 args)', () => {
  const wf = {
    name: 'Zero-Input Python Node',
    nodes: [
      { id: 's1', type: 'start', data: { outputs: [{ name: 'q' }] } },
      {
        id: 'c_empty_body',
        type: 'code',
        data: {
          language: 'python3',
          code: '',
          inputs: [],
          outputs: [{ name: 'result', type: 'string' }],
        },
      },
      {
        id: 'c_zero_args',
        type: 'code',
        data: {
          language: 'python3',
          code: 'import uuid\nasync def main(args: Args) -> Output:\n    params = args.params\n    return {"uid": str(uuid.uuid4()), "fallback": params.get("missing", "ok")}',
          inputs: [],
          outputs: [{ name: 'uid', type: 'string' }],
        },
      },
      { id: 'e1', type: 'end', data: { inputs: [{ name: 'out', ref: { nodeId: 'c_zero_args', name: 'uid' } }] } },
    ],
    edges: [
      { source: 's1', target: 'c_empty_body' },
      { source: 'c_empty_body', target: 'c_zero_args' },
      { source: 'c_zero_args', target: 'e1' },
    ],
  };

  const res = convertCozeToDify(wf);
  assert.equal(res.ok, true);
  assert.equal(res.validation.passed, true);

  const emptyNode = res.dsl.workflow.graph.nodes.find((n) => n.id === 'c_empty_body');
  assert.deepEqual(emptyNode.data.variables, []);
  assert.ok(emptyNode.data.code.includes('def main() -> dict:'));
  assert.ok(!emptyNode.data.code.includes('arg1'));

  const zeroNode = res.dsl.workflow.graph.nodes.find((n) => n.id === 'c_zero_args');
  assert.deepEqual(zeroNode.data.variables, []);
  assert.ok(zeroNode.data.code.includes('def main() -> dict:'));
  assert.ok(zeroNode.data.code.includes('params = {}'));
  assert.ok(!zeroNode.data.code.includes('arg1'));

  // Execute both generated Python functions with 0 arguments in real python3
  for (const pySrc of [emptyNode.data.code, zeroNode.data.code]) {
    execFileSync(
      'python3',
      ['-c', 'import sys; ns = {}; exec(sys.stdin.read(), ns); out = ns["main"](); assert isinstance(out, dict)'],
      { input: pySrc, encoding: 'utf8' }
    );
  }
});

test('Audit P1-3 regression: HTTP node structured headers (object, kv array, string) format to newline Key: Value with variable rewrite', () => {
  const wf = {
    name: 'HTTP Structured Headers',
    nodes: [
      {
        id: '100001',
        type: 'start',
        data: {
          outputs: [
            { name: 'api_token', type: 'string' },
            { name: 'tenant_id', type: 'string' },
          ],
        },
      },
      {
        id: '100002',
        type: 'http',
        data: {
          title: 'Obj Headers',
          method: 'POST',
          url: 'https://api.example.com/v1/items',
          headers: {
            Authorization: 'Bearer {{api_token}}',
            'X-Tenant': '{{100001.tenant_id}}',
          },
        },
      },
      {
        id: '100003',
        type: 'http',
        data: {
          title: 'Array Headers',
          method: 'GET',
          url: 'https://api.example.com/v1/status',
          headers: [
            { key: 'Authorization', value: 'Bearer {{api_token}}' },
            { name: 'X-Trace', ref: { nodeId: '100001', name: 'tenant_id' } },
            { name: 'Accept', input: { value: { content: 'application/json' } } },
          ],
        },
      },
      {
        id: '100004',
        type: 'http',
        data: {
          title: 'String Headers',
          method: 'GET',
          url: 'https://api.example.com/v1/ping',
          headers: 'X-Auth: {{api_token}}\nAccept: text/plain',
        },
      },
      { id: '100005', type: 'end', data: { inputs: [{ name: 'body', ref: { nodeId: '100004', name: 'body' } }] } },
    ],
    edges: [
      { source: '100001', target: '100002' },
      { source: '100002', target: '100003' },
      { source: '100003', target: '100004' },
      { source: '100004', target: '100005' },
    ],
  };

  const res = convertCozeToDify(wf);
  assert.equal(res.ok, true);
  assert.equal(res.validation.passed, true);
  assert.ok(!res.yamlText.includes('[object Object]'));

  const hObj = res.dsl.workflow.graph.nodes.find((n) => n.id === '100002');
  assert.equal(
    hObj.data.headers,
    'Authorization: Bearer {{#100001.api_token#}}\nX-Tenant: {{#100001.tenant_id#}}'
  );

  const hArr = res.dsl.workflow.graph.nodes.find((n) => n.id === '100003');
  assert.equal(
    hArr.data.headers,
    'Authorization: Bearer {{#100001.api_token#}}\nX-Trace: {{#100001.tenant_id#}}\nAccept: application/json'
  );

  const hStr = res.dsl.workflow.graph.nodes.find((n) => n.id === '100004');
  assert.equal(hStr.data.headers, 'X-Auth: {{#100001.api_token#}}\nAccept: text/plain');

  // PyYAML round-trip verification
  execFileSync(
    'python3',
    [
      '-c',
      'import sys\ntry:\n import yaml\nexcept ImportError:\n sys.exit(0)\nd = yaml.safe_load(sys.stdin.read())\nnodes = {n["id"]: n["data"] for n in d["workflow"]["graph"]["nodes"]}\nassert nodes["100002"]["headers"] == "Authorization: Bearer {{#100001.api_token#}}\\nX-Tenant: {{#100001.tenant_id#}}"\nassert nodes["100003"]["headers"] == "Authorization: Bearer {{#100001.api_token#}}\\nX-Trace: {{#100001.tenant_id#}}\\nAccept: application/json"',
    ],
    { input: res.yamlText, encoding: 'utf8' }
  );
});
