#!/usr/bin/env node
/**
 * Build script for Coze2Dify (https://coze2dify.solxkit.com).
 * Generates 8 static SEO pages (Chinese primary + dedicated English landing page) + sitemap.xml.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pricing = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/pricing.json'), 'utf8'));
const affiliates = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/affiliates.json'), 'utf8'));

const SITE_URL = pricing.siteUrl.replace(/\/+$/, '');
const LAST_VERIFIED = pricing.lastVerified;

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeJsonLd(obj) {
  return JSON.stringify(obj).replace(/<\//g, '<\\/');
}

function renderShell({ title, description, canonicalPath, base, lang = 'zh-CN', bodyHtml, jsonLd = null, includeAppJs = true, includeHreflang = false }) {
  const isEn = lang === 'en';
  const canonical = `${SITE_URL}${canonicalPath}`;
  const ldScript = jsonLd
    ? `\n  <script type="application/ld+json">${safeJsonLd(jsonLd)}</script>`
    : '';
  const hreflangTags = includeHreflang
    ? `\n  <link rel="alternate" hreflang="zh-CN" href="${SITE_URL}/">\n  <link rel="alternate" hreflang="en" href="${SITE_URL}/en/">\n  <link rel="alternate" hreflang="x-default" href="${SITE_URL}/">`
    : '';

  const stripText = isEn
    ? 'Coze legacy Pro / Team / Enterprise plans on Volcengine shut down Dec 31, 2026. Convert your workflow JSON to Dify DSL locally below.'
    : '提醒：扣子（Coze）火山引擎旧版个人进阶/团队/企业套餐将于 2026 年 12 月 31 日下线，支持 100% 本地把工作流 JSON 转成 Dify .yml 配置文件。';

  const navHtml = isEn
    ? `
        <a href="${esc(base)}/en/#converter">JSON to Dify Converter</a>
        <a href="${esc(base)}/en/#calculator">Hosting Cost Calculator</a>
        <a href="${esc(base)}/">中文版</a>
        <a href="${esc(base)}/methodology.html">Methodology</a>
        <a href="${esc(base)}/disclosure.html">Disclosure</a>`
    : `
        <a href="${esc(base)}/#converter">工作流一键转 Dify</a>
        <a href="${esc(base)}/#calculator">平替算账器</a>
        <a href="${esc(base)}/#guides">搬家攻略</a>
        <a href="${esc(base)}/en/">English</a>
        <a href="${esc(base)}/methodology.html">转换规则</a>
        <a href="${esc(base)}/disclosure.html">隐私声明</a>`;

  return `<!DOCTYPE html>
<html lang="${esc(lang)}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="referrer" content="strict-origin-when-cross-origin">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' https://static.cloudflareinsights.com; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://cloudflareinsights.com; object-src 'none'; base-uri 'self'; form-action 'self'">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${esc(canonical)}">${hreflangTags}
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${esc(canonical)}">
  <link rel="icon" type="image/svg+xml" href="${esc(base)}/assets/favicon.svg">
  <link rel="stylesheet" href="${esc(base)}/assets/css/styles.css">${ldScript}
</head>
<body>
  <div class="shutdown-strip">${esc(stripText)}</div>
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="${esc(base)}/${isEn ? 'en/' : ''}">
        <img src="${esc(base)}/assets/favicon.svg" alt="Coze2Dify" width="26" height="26">
        <span>Coze2Dify</span>
      </a>
      <nav class="nav-links" aria-label="Primary navigation">${navHtml}</nav>
    </div>
  </header>
  <main class="container">
    ${bodyHtml}
  </main>
  <footer class="site-footer">
    <div class="container footer-inner">
      <div>
        <strong>Coze2Dify</strong> by SolxKit &middot; ${isEn ? '100% Browser-Local Coze to Dify DSL Migrator' : '独立开源工作流搬家工具（100% 浏览器本地运行）'} &middot; Verified ${esc(LAST_VERIFIED)}
      </div>
      <div class="footer-links">
        <a href="${esc(base)}/">${isEn ? 'Chinese Hub' : '中文首页'}</a>
        <a href="${esc(base)}/en/">English</a>
        <a href="${esc(base)}/methodology.html">${isEn ? 'Methodology' : '规则与来源'}</a>
        <a href="${esc(base)}/disclosure.html">${isEn ? 'Disclosure' : '隐私与披露'}</a>
        <a href="${esc(base)}/sitemap.xml">Sitemap</a>
      </div>
    </div>
  </footer>${includeAppJs ? `\n  <script type="module" src="${esc(base)}/assets/js/app.js"></script>` : ''}
  <!-- Cloudflare Web Analytics --><script type='module' src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{"token": "4a81bf0c6f8843b5af100f5c91f4832d"}'></script><!-- End Cloudflare Web Analytics -->
</body>
</html>
`;
}

function renderToolkit({ base, lang = 'zh' }) {
  const isEn = lang === 'en';
  return `
  <div id="coze2dify-app" data-base="${esc(base)}" data-lang="${esc(lang)}">
    <section id="converter" class="card">
      <h2>${isEn ? '1. Coze Workflow JSON -> Dify DSL (.yml) Local Converter' : '1. 扣子（Coze）工作流 JSON 一键转 Dify DSL 配置文件'}</h2>
      <p class="card-lead">${isEn
        ? 'Paste your Coze / Coze Studio workflow JSON or pick a local .json file. All prompt variable rewrites, Python code adaptations, and YAML serialization happen 100% locally in your browser.'
        : '粘贴或本地上传从扣子 / Coze Studio 导出的工作流 JSON，浏览器本地自动完成变量引用重写、Python 代码节点改写与导入前体检，提示词和业务数据绝不上传服务器。'}</p>
      <div class="preset-row">
        <button type="button" class="btn btn-secondary btn-sm" data-sample="ecommerceCs">${isEn ? 'Sample 1: E-commerce Support RAG' : '载入示例 1：电商售后客服（意图+知识库+HTTP）'}</button>
        <button type="button" class="btn btn-secondary btn-sm" data-sample="contentAudit">${isEn ? 'Sample 2: Code + Branch + Plugin Bridge' : '载入示例 2：内容合规审核（代码+分支+独占插件）'}</button>
        <button type="button" class="btn btn-secondary btn-sm" data-sample="crossborderCopy">${isEn ? 'Sample 3: 100% Auto LLM Pipeline' : '载入示例 3：跨境文案生成（100% 自动直转）'}</button>
        <label class="btn btn-primary btn-sm file-input-label">
          <span>${isEn ? 'Load Local .json File' : '本地选择 .json 文件'}</span>
          <input type="file" id="cozeFileUpload" accept=".json,application/json" class="visually-hidden">
        </label>
      </div>
      <div class="controls-grid">
        <div class="field">
          <label for="difyModeSelect">${isEn ? 'Target Dify App Mode' : '目标 Dify 应用模式'}</label>
          <select id="difyModeSelect">
            <option value="workflow">${isEn ? 'Workflow (Start -> End)' : 'Workflow 自动化工作流（Start -> End）'}</option>
            <option value="advanced-chat">${isEn ? 'Chatflow (Start -> Answer)' : 'Chatflow 对话流（Start -> Answer）'}</option>
          </select>
        </div>
        <div class="field">
          <label for="modelProviderSelect">${isEn ? 'Default Dify Model Provider' : '默认 Dify 模型供应商'}</label>
          <select id="modelProviderSelect">
            <option value="deepseek">deepseek</option>
            <option value="tongyi">${isEn ? 'tongyi (Qwen)' : 'tongyi（通义千问）'}</option>
            <option value="openai">openai</option>
            <option value="anthropic">anthropic</option>
          </select>
        </div>
        <div class="field">
          <label for="modelNameInput">${isEn ? 'Fallback Model Name' : '默认兜底模型名'}</label>
          <input type="text" id="modelNameInput" value="deepseek-chat" placeholder="deepseek-chat">
        </div>
      </div>

      <div class="field">
        <label for="cozeJsonInput">${isEn ? 'Coze / Coze Studio Workflow JSON Input' : '扣子工作流 JSON 输入区'}</label>
        <textarea id="cozeJsonInput" spellcheck="false" placeholder="{ &quot;nodes&quot;: [...], &quot;edges&quot;: [...] }"></textarea>
      </div>

      <div class="kpi-grid">
        <div class="kpi kpi-good">
          <div class="kpi-lbl">${isEn ? 'Auto-Converted Node Rate' : '自动直转节点占比'}</div>
          <div class="kpi-val" id="kpiAutoRate">83%</div>
          <div class="kpi-sub">${isEn ? 'Honest 80%+20% migration breakdown' : '诚实标注能直转的骨架 + 需人工补绑的 20% 节点'}</div>
        </div>
        <div class="kpi kpi-warn">
          <div class="kpi-lbl">${isEn ? 'Coze Legacy Plan Cutoff' : '扣子旧版下线节点'}</div>
          <div class="kpi-val">2026-12-31</div>
          <div class="kpi-sub">${isEn ? 'New enterprise plans sunset 2027-12-31' : '火山引擎旧企业/团队/个人进阶版下线'}</div>
        </div>
        <div class="kpi">
          <div class="kpi-lbl">${isEn ? 'Est. 12m Savings vs Manual' : '较人工逐条重画预计省下'}</div>
          <div class="kpi-val" id="kpiManualSave">${isEn ? '$550' : '¥4,000'}</div>
          <div class="kpi-sub">${isEn ? 'Based on hosting calculator below' : '按下方团队工作流数量实时测算'}</div>
        </div>
      </div>

      <div id="conversionReportWrap" aria-live="polite"></div>

      <h3>${isEn ? 'Generated Dify DSL (.yml) — Ready for Studio -> Import DSL' : '生成的 Dify 标准 DSL 配置（.yml，可直接导入 Dify 工作室）'}</h3>
      <pre class="code-block" id="difyYamlOutput"></pre>

      <div class="btn-row">
        <button type="button" id="copyYamlBtn" class="btn btn-good">${isEn ? 'Copy Dify YAML' : '复制 Dify YAML'}</button>
        <button type="button" id="downloadYamlBtn" class="btn btn-primary">${isEn ? 'Download .yml DSL' : '下载 .yml 配置文件'}</button>
        <button type="button" id="downloadChecklistBtn" class="btn btn-secondary">${isEn ? 'Download QA Checklist (.md)' : '下载人工补绑清单 (.md)'}</button>
        <button type="button" id="downloadCsvBtn" class="btn btn-secondary">${isEn ? 'Export Node Audit (.csv)' : '导出节点体检表 (.csv)'}</button>
        <span id="copyToast" class="toast" aria-live="polite"></span>
      </div>

      <h3>${isEn ? 'Auto-Generated HTTP Bridge Stub for Coze-Exclusive Plugins' : '扣子独占插件 / 内置数据库 HTTP 替代桥接代码（FastAPI）'}</h3>
      <pre class="code-block" id="bridgeStubOutput"></pre>
      <div class="btn-row">
        <button type="button" id="downloadBridgeBtn" class="btn btn-secondary btn-sm">${isEn ? 'Download coze_plugin_bridge.py Stub' : '下载 coze_plugin_bridge.py 桥接脚手架'}</button>
      </div>
    </section>

    <section id="calculator" class="card">
      <h2>${isEn ? '2. 2027 Coze Replacement 12-Month Cost Calculator (Dify vs FastGPT vs n8n)' : '2. 扣子平替 12 个月私有化与托管账单算账器'}</h2>
      <p class="card-lead">${isEn
        ? 'Compare self-hosted Dify, Dify Cloud Pro, FastGPT, n8n, and manual agency rebuild costs across your workflow count and monthly execution volume.'
        : '输入团队工作流数量和每月调用量，横向对比 Dify 自部署、Dify Cloud、FastGPT、n8n 与人工逐条重画的 12 个月真实总成本。'}</p>
      <div class="controls-grid">
        <div class="field">
          <label for="workflowsInput">${isEn ? 'Workflows to Migrate (1–100)' : '需迁移的工作流数量（1–100 条）'}</label>
          <input type="number" id="workflowsInput" min="1" max="100" value="5">
        </div>
        <div class="field">
          <label for="monthlyRunsInput">${isEn ? 'Monthly Workflow Runs' : '每月总运行次数（1,000–500,000）'}</label>
          <input type="number" id="monthlyRunsInput" min="1000" max="500000" step="1000" value="20000">
        </div>
        <div class="field">
          <label for="currencySelect">${isEn ? 'Currency' : '显示币种'}</label>
          <select id="currencySelect">
            <option value="CNY">${isEn ? 'CNY (¥ RMB)' : '人民币 (¥ CNY)'}</option>
            <option value="USD">${isEn ? 'USD ($)' : '美元 ($ USD)'}</option>
          </select>
        </div>
        <div class="field">
          <label><input type="checkbox" id="privateOnlyCheck"> ${isEn ? 'Self-hosted / Private data only' : '只看可私有化部署方案'}</label>
        </div>
      </div>

      <div id="costChartWrap" aria-live="polite"></div>

      <div class="table-wrap">
        <table class="compare-table">
          <thead>
            <tr>
              <th>${isEn ? 'Platform / Path' : '迁移落地方案'}</th>
              <th>${isEn ? 'Type' : '类型'}</th>
              <th>${isEn ? 'One-Time' : '一次性投入'}</th>
              <th>${isEn ? 'Monthly Est.' : '月均开销'}</th>
              <th>${isEn ? '12-Month Total' : '12 个月总账'}</th>
              <th>${isEn ? '24-Month Total' : '24 个月总账'}</th>
              <th>${isEn ? 'Action' : '直达'}</th>
            </tr>
          </thead>
          <tbody id="costTableBody"></tbody>
        </table>
      </div>
      <div class="btn-row">
        <button type="button" id="shareCostBtn" class="btn btn-secondary btn-sm">${isEn ? 'Copy Shareable Cost Scenario URL' : '复制可分享的算账链接'}</button>
      </div>
    </section>
  </div>`;
}

const GUIDE_PAGES = [
  {
    slug: 'coze-to-dify',
    title: '扣子（Coze）企业版下线迁移 Dify 全流程实操与报错排查指南（2027）',
    shortTitle: '扣子迁移 Dify 全流程指南',
    description: '详述扣子工作流导出 JSON、自动转成 Dify 0.1.5 DSL、补绑知识库与校验连线变量的完整避坑步骤。',
    steps: [
      '从扣子 / Coze Studio 导出原工作流 JSON，优先按业务线把每条流程单独保存。',
      '用 Coze2Dify 在浏览器本地转换为 Dify .yml，检查顶部体检分与需人工补绑的 20% 节点清单。',
      '在 Dify 工作室点击「导入 DSL 文件」，先在全局模型供应商里配好 DeepSeek / 通义千问 / OpenAI API Key。',
      '把原扣子知识库文档重新上传进 Dify 知识库，并在已保留的 knowledge-retrieval 节点里勾选对应库 ID。',
      '逐条点击 Dify 画布的「预览运行」，对照原扣子测试集验证变量传递与分支条件。',
    ],
  },
  {
    slug: 'coze-plugins-bridge',
    title: '扣子字节系独占插件改写为 Dify HTTP / OpenAPI 桥接服务指南',
    shortTitle: '扣子独占插件改写 HTTP 桥接',
    description: '解决头条搜索、抖音/飞书内置插件与扣子内置数据库无法直接导入 Dify 的难题，附自动生成的 FastAPI 桥接模板。',
    steps: [
      '字节生态独占插件（如头条搜索、火山内置工具）和扣子托管数据库没有公开通用接口，任何工具都无法凭空无损直转。',
      'Coze2Dify 会把每个 plugin/database 节点自动转换成标准 Dify http-request 节点并保留上下游连线。',
      '点击「下载 coze_plugin_bridge.py 桥接脚手架」，把接口内部换成 Tavily / SearchApi / 自有数据库查询逻辑，5 分钟部署在同台 Docker 主机上。',
      '在 Dify 的 HTTP 请求节点填入内网桥接地址（如 http://host.docker.internal:8088/coze-bridge/...）即可打通全流程。',
    ],
  },
  {
    slug: 'coze-code-node',
    title: '扣子 Python / JS 代码节点无痛改写为 Dify Code 节点指南',
    shortTitle: '扣子代码节点改写 Dify',
    description: '拆解 Coze async def main(args: Args) 与 Dify 同步 def main(...) -> dict 的签名差异、入参声明与沙盒依赖限制。',
    steps: [
      '扣子 Python 节点使用 async def main(args: Args) -> Output 并通过 args.params 取值，直接粘进 Dify 会报语法或参数错误。',
      'Dify Code 节点要求同步函数 def main(arg1: str, ...) -> dict，并且入参名必须与面板里声明的 variables 一一对应。',
      'Coze2Dify 在转换时会自动把 async def main(args: Args) 改写成标准 def main(...) 并注入 params 字典兼容层，同时自动声明 outputs 字段类型。',
      '注意 Dify 代码沙盒默认禁用部分第三方 pip 包，若原扣子脚本依赖外部 SDK，建议直接放到 HTTP 桥接微接口里调用。',
    ],
  },
];

const FAQS_ZH = [
  {
    q: '扣子工作流能 100% 一键无损转成 Dify 吗？',
    a: '不能，谁承诺 100% 无损都是在画大饼。Start/End、LLM 提示词、条件分支、意图识别、HTTP、代码和模板拼接这 80% 骨架可以高准确率自动直转；但字节独占插件、托管知识库文档和内置数据库必须人工补绑或走 HTTP 桥接，本工具会明确列出每项替代步骤。',
  },
  {
    q: '我把公司的扣子工作流 JSON 粘进来，提示词和接口密钥会泄露吗？',
    a: '不会。Coze2Dify 是纯静态单页应用，受严格 CSP 安全头保护，所有 JSON 解析、变量替换和 YAML 生成全部在您本机浏览器内存里完成，零后端上传。',
  },
  {
    q: '转换出来的 .yml 导进 Dify 提示模型不可用怎么办？',
    a: '先在 Dify 右上角「设置 -> 模型供应商」配置好您自己的 DeepSeek、通义千问或 OpenAI API Key，再在转换器上方选好对应的默认供应商名重新导出即可。',
  },
];

function renderGuidesSection(base) {
  const cards = GUIDE_PAGES.map((g) => `
    <a class="guide-card" href="${esc(base)}/migrate/${esc(g.slug)}.html">
      <h3>${esc(g.shortTitle)}</h3>
      <p>${esc(g.description)}</p>
    </a>`).join('');
  return `<section id="guides" class="card">
    <h2>扣子搬家 Dify 实操攻略与横评</h2>
    <div class="guide-grid">
      ${cards}
      <a class="guide-card" href="${esc(base)}/compare/dify-vs-fastgpt-vs-n8n.html">
        <h3>Dify vs FastGPT vs n8n 私有化横评</h3>
        <p>拆解 2027 年扣子撤离后三大开源平替的服务器配置、知识库能力与 12 个月真实成本。</p>
      </a>
    </div>
  </section>`;
}

function renderFaqSection() {
  const items = FAQS_ZH.map((f) => `
    <details>
      <summary>${esc(f.q)}</summary>
      <p>${esc(f.a)}</p>
    </details>`).join('');
  return `<section class="card">
    <h2>常见问题解答</h2>
    <div class="faq-list">${items}</div>
  </section>`;
}

function writePage(relPath, html) {
  const fullPath = path.join(ROOT, relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, html, 'utf8');
}

const builtUrls = [];

// 1. Chinese Home
writePage(
  'index.html',
  renderShell({
    title: 'Coze2Dify — 扣子 (Coze) 工作流一键转 Dify DSL 搬家工具与私有化算账器',
    description: '免费、100% 浏览器本地运行的扣子工作流转 Dify .yml 配置文件工具，自动重写提示词变量与 Python 代码节点、识别独占插件并生成 HTTP 桥接与 12 个月私有化成本对比。',
    canonicalPath: '/',
    base: '.',
    lang: 'zh-CN',
    includeHreflang: true,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'SoftwareApplication',
          name: 'Coze2Dify — 扣子工作流转 Dify DSL 工具',
          applicationCategory: 'DeveloperApplication',
          operatingSystem: 'Any (Browser-Local)',
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'CNY' },
          url: `${SITE_URL}/`,
        },
        {
          '@type': 'FAQPage',
          mainEntity: FAQS_ZH.map((f) => ({
            '@type': 'Question',
            name: f.q,
            acceptedAnswer: { '@type': 'Answer', text: f.a },
          })),
        },
      ],
    },
    bodyHtml: `
      <section class="hero">
        <span class="eyebrow">扣子旧版 2026-12-31 下线搬家工具 &middot; 100% 本地零上传</span>
        <h1>扣子（Coze）工作流一键转开源 Dify 配置文件</h1>
        <p class="hero-sub">30 秒把扣子 / Coze Studio 导出的工作流 JSON 转换成可直接导入 Dify 工作室的标准 <code>.yml</code> 文件：自动直转 80% 核心节点骨架、重写变量引用与 Python 入口函数，并把剩下 20% 独占插件和知识库清清楚楚列出替代清单。</p>
        <div class="disclosure-bar">${esc(affiliates.disclosureText)}</div>
      </section>
      ${renderToolkit({ base: '.', lang: 'zh' })}
      ${renderGuidesSection('.')}
      ${renderFaqSection()}
    `,
  })
);
builtUrls.push('/');

// 2. English Landing Page
writePage(
  'en/index.html',
  renderShell({
    title: 'Coze2Dify — Free Browser-Local Coze Workflow JSON to Dify DSL (.yml) Converter',
    description: 'Convert ByteDance Coze / Coze Studio workflow JSON into valid Dify 0.1.5 DSL YAML locally in your browser. Rewrites prompt variables, Python code nodes, and generates FastAPI bridges for Coze plugins.',
    canonicalPath: '/en/',
    base: '..',
    lang: 'en',
    includeHreflang: true,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'Coze2Dify — Coze to Dify DSL Converter',
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'Any (Browser-Local)',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      url: `${SITE_URL}/en/`,
    },
    bodyHtml: `
      <section class="hero">
        <span class="eyebrow">100% Browser-Local &middot; Zero Data Uploads</span>
        <h1>Convert Coze Workflows to Open-Source Dify DSL (.yml) in Seconds</h1>
        <p class="hero-sub">Migrating off Coze before the Dec 31, 2026 legacy plan shutdown? Paste your Coze / Coze Studio JSON to auto-convert 80% of nodes, rewrite variable selectors and Python code stubs, and get a transparent checklist + FastAPI HTTP bridge for proprietary plugins.</p>
        <div class="disclosure-bar">${esc(affiliates.disclosureTextEn)}</div>
      </section>
      ${renderToolkit({ base: '..', lang: 'en' })}
    `,
  })
);
builtUrls.push('/en/');

// 3. Guide Pages
for (const g of GUIDE_PAGES) {
  const rel = `migrate/${g.slug}.html`;
  const stepsHtml = g.steps.map((s) => `<li class="finding-item finding-item-good">${esc(s)}</li>`).join('');
  writePage(
    rel,
    renderShell({
      title: g.title,
      description: g.description,
      canonicalPath: `/${rel}`,
      base: '..',
      lang: 'zh-CN',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'HowTo',
        name: g.title,
        description: g.description,
        step: g.steps.map((text, idx) => ({ '@type': 'HowToStep', position: idx + 1, text })),
      },
      bodyHtml: `
        <section class="hero">
          <span class="eyebrow">搬家实操指南 &middot; 核验于 ${esc(LAST_VERIFIED)}</span>
          <h1>${esc(g.title)}</h1>
          <p class="hero-sub">${esc(g.description)}</p>
        </section>
        <section class="card">
          <h2>关键迁移步骤</h2>
          <ul class="findings-list">${stepsHtml}</ul>
        </section>
        ${renderToolkit({ base: '..', lang: 'zh' })}
        ${renderGuidesSection('..')}
      `,
    })
  );
  builtUrls.push(`/${rel}`);
}

// 4. Compare Page
writePage(
  'compare/dify-vs-fastgpt-vs-n8n.html',
  renderShell({
    title: '2027 扣子平替横评：Dify vs FastGPT vs n8n 私有化部署与功能对比',
    description: '从扣子撤离选哪家？横向对比 Dify、FastGPT 与 n8n 在可视化工作流、中文知识库、插件生态与 12 个月云服务器账单上的真实差异。',
    canonicalPath: '/compare/dify-vs-fastgpt-vs-n8n.html',
    base: '..',
    lang: 'zh-CN',
    bodyHtml: `
      <section class="hero">
        <span class="eyebrow">2027 开源平替横评 &middot; 核验于 ${esc(LAST_VERIFIED)}</span>
        <h1>扣子下线选哪家：Dify vs FastGPT vs n8n 实战对比</h1>
        <p class="hero-sub">没有万能方案，按您的业务核心诉求（多分支智能体、重知识库问答、或重外部 API 自动化）精准选型最省钱。</p>
      </section>
      <section class="card">
        <h2>核心维度横评表</h2>
        <div class="table-wrap">
          <table class="compare-table">
            <thead><tr><th>对比维度</th><th>Dify</th><th>FastGPT</th><th>n8n</th></tr></thead>
            <tbody>
              <tr><td><strong>与扣子工作流相似度</strong></td><td>最高（画布/节点/DSL 最接近）</td><td>中等（偏对话与知识库编排）</td><td>偏传统自动化工作流</td></tr>
              <tr><td><strong>中文知识库 (RAG)</strong></td><td>完善，支持多路召回与重排</td><td>极强，中文切片与 QA 对成熟</td><td>需外接向量库节点</td></tr>
              <tr><td><strong>外部工具与 Webhook</strong></td><td>内置 HTTP 与自定义 OpenAPI 工具</td><td>支持 HTTP 插件</td><td>最强（400+ 现成官方连接器）</td></tr>
              <tr><td><strong>推荐自部署配置</strong></td><td>4核8G（约 ¥180/月）</td><td>4核8G（约 ¥180/月）</td><td>2核4G（约 ¥75/月）</td></tr>
              <tr><td><strong>最佳适用场景</strong></td><td>从扣子直接平替各类 AI 工作流与客服</td><td>重文档检索的垂直行业问答库</td><td>定时抓取、表格同步与多系统集成</td></tr>
            </tbody>
          </table>
        </div>
      </section>
      ${renderToolkit({ base: '..', lang: 'zh' })}
      ${renderGuidesSection('..')}
    `,
  })
);
builtUrls.push('/compare/dify-vs-fastgpt-vs-n8n.html');

// 5. Methodology Page
const sourcesHtml = pricing.sources
  .map((s) => `<li class="finding-item"><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.name)}</a></li>`)
  .join('');

writePage(
  'methodology.html',
  renderShell({
    title: '转换映射规则与数据来源说明 — Coze2Dify',
    description: '公开透明说明 Coze2Dify 的节点映射表、YAML 安全序列化规则、导入前 DSL 校验逻辑与官方价格数据来源。',
    canonicalPath: '/methodology.html',
    base: '.',
    lang: 'zh-CN',
    includeAppJs: false,
    bodyHtml: `
      <section class="hero">
        <span class="eyebrow">公开方法论 &middot; 最近核验 ${esc(LAST_VERIFIED)}</span>
        <h1>节点映射规则、校验标准与数据来源</h1>
        <p class="hero-sub">我们坚持透明标注能直转与需人工补绑的边界，所有转换规则与官方定价核验日期均公开可查。</p>
      </section>
      <section class="card">
        <h2>支持的扣子 -> Dify 节点映射矩阵</h2>
        <div class="table-wrap">
          <table class="compare-table">
            <thead><tr><th>扣子原节点类型</th><th>目标 Dify 节点</th><th>自动化程度</th></tr></thead>
            <tbody>
              <tr><td>Start (1)</td><td>start</td><td>自动直转（变量与类型）</td></tr>
              <tr><td>End (2) / Message (13)</td><td>end / answer</td><td>自动直转（自动适配 Workflow/Chatflow）</td></tr>
              <tr><td>LLM (3)</td><td>llm</td><td>自动直转（重写提示词变量引用）</td></tr>
              <tr><td>Code (5)</td><td>code</td><td>自动改写 async main(args) 为同步入口</td></tr>
              <tr><td>Selector / If (8)</td><td>if-else</td><td>自动直转条件分支</td></tr>
              <tr><td>Intent (22)</td><td>question-classifier</td><td>自动直转意图分类与分支</td></tr>
              <tr><td>HTTP (45) / Text (15)</td><td>http-request / template-transform</td><td>自动直转</td></tr>
              <tr><td>Knowledge (6)</td><td>knowledge-retrieval</td><td>保留拓扑，导入后需在 Dify 勾选知识库</td></tr>
              <tr><td>Plugin (4) / Database (12)</td><td>http-request (桥接)</td><td>自动生成 FastAPI 桥接脚手架与人工清单</td></tr>
            </tbody>
          </table>
        </div>
      </section>
      <section class="card">
        <h2>核验参考来源</h2>
        <ul class="findings-list">${sourcesHtml}</ul>
      </section>
    `,
  })
);
builtUrls.push('/methodology.html');

// 6. Disclosure Page
writePage(
  'disclosure.html',
  renderShell({
    title: '本地零上传隐私承诺与联盟披露 — Coze2Dify',
    description: 'Coze2Dify 隐私安全保障、CSP 零外传声明与推广链接透明披露。',
    canonicalPath: '/disclosure.html',
    base: '.',
    lang: 'zh-CN',
    includeAppJs: false,
    bodyHtml: `
      <section class="hero">
        <span class="eyebrow">隐私承诺与合规披露</span>
        <h1>100% 本地运行零上传声明</h1>
        <p class="hero-sub">${esc(affiliates.disclosureText)}</p>
      </section>
      <section class="card">
        <h2>独立性声明</h2>
        <p>Coze2Dify 由 SolxKit 独立开发维护，与字节跳动（扣子/Coze）及 LangGenius（Dify）均无官方隶属关系。我们严禁破解任何闭源平台后台接口，也不代存任何用户账号密码。</p>
        <p>如需反馈新版本 Dify DSL 字段变更或提交纠错，请联系 <a href="mailto:wj.solxnp@gmail.com">wj.solxnp@gmail.com</a>。</p>
      </section>
    `,
  })
);
builtUrls.push('/disclosure.html');

// 7. Sitemap.xml
const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${builtUrls
  .map((u) => `  <url>\n    <loc>${SITE_URL}${u}</loc>\n    <lastmod>${LAST_VERIFIED}</lastmod>\n  </url>`)
  .join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), sitemapXml, 'utf8');

console.log(`Built ${builtUrls.length} pages + sitemap.xml for ${SITE_URL}`);
