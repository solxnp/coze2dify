import {
  SAMPLE_COZE_WORKFLOWS,
  convertCozeToDify,
  generateChecklistMd,
  generateMigrationCsv,
} from './coze-to-dify.js';
import { comparePlatforms, parseParams, serializeParams } from './pricing-engine.js';
import { renderCostChartSvg } from './charts.js';

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const PROVIDER_DEFAULT_MODELS = {
  deepseek: 'deepseek-chat',
  tongyi: 'qwen-plus',
  openai: 'gpt-4o-mini',
  anthropic: 'claude-3-5-sonnet-latest',
};

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeHref(raw) {
  const s = String(raw ?? '').trim();
  return /^(https?:\/\/|#)/.test(s) ? s : '#';
}

function downloadFile(filename, content, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function debounce(fn, ms) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

async function initApp() {
  const root = document.getElementById('coze2dify-app');
  if (!root) return;

  const base = root.dataset.base || '.';
  const lang = root.dataset.lang === 'en' ? 'en' : 'zh';

  let pricingData = null;
  let affiliatesData = null;
  try {
    const [pRes, aRes] = await Promise.all([
      fetch(`${base}/data/pricing.json`),
      fetch(`${base}/data/affiliates.json`),
    ]);
    if (pRes.ok) pricingData = await pRes.json();
    if (aRes.ok) affiliatesData = await aRes.json();
  } catch (err) {
    console.error('Failed to load Coze2Dify data:', err);
  }

  const cozeInput = document.getElementById('cozeJsonInput');
  const fileUpload = document.getElementById('cozeFileUpload');
  const modeSelect = document.getElementById('difyModeSelect');
  const providerSelect = document.getElementById('modelProviderSelect');
  const modelNameInput = document.getElementById('modelNameInput');
  const yamlOutput = document.getElementById('difyYamlOutput');
  const bridgeOutput = document.getElementById('bridgeStubOutput');
  const reportWrap = document.getElementById('conversionReportWrap');
  const toastEl = document.getElementById('copyToast');

  const workflowsInput = document.getElementById('workflowsInput');
  const runsInput = document.getElementById('monthlyRunsInput');
  const currencySelect = document.getElementById('currencySelect');
  const privateOnlyCheck = document.getElementById('privateOnlyCheck');
  const chartWrap = document.getElementById('costChartWrap');
  const tbody = document.getElementById('costTableBody');
  const kpiAutoRate = document.getElementById('kpiAutoRate');
  const kpiManualSave = document.getElementById('kpiManualSave');

  let lastResult = null;
  let userCustomizedModel = false;

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    setTimeout(() => {
      if (toastEl.textContent === msg) toastEl.textContent = '';
    }, 2400);
  }

  function runConversion() {
    if (!cozeInput || !yamlOutput || !reportWrap) return;
    const res = convertCozeToDify(cozeInput.value, {
      lang,
      mode: modeSelect?.value || 'workflow',
      modelProvider: providerSelect?.value || 'deepseek',
      modelName: modelNameInput?.value || 'deepseek-chat',
      overrideNodeModel: userCustomizedModel,
    });

    if (!res.ok) {
      lastResult = null;
      yamlOutput.textContent = '';
      if (bridgeOutput) bridgeOutput.textContent = '';
      if (kpiAutoRate) kpiAutoRate.textContent = '--';
      reportWrap.innerHTML = `<div class="status-banner status-fail">${escHtml(res.error)}</div>`;
      return;
    }

    lastResult = res;
    yamlOutput.textContent = res.yamlText;
    if (bridgeOutput) bridgeOutput.textContent = res.bridgeCode;
    if (kpiAutoRate) kpiAutoRate.textContent = `${res.report.autoRate}%`;

    const val = res.validation;
    const bannerClass = val.passed ? (res.report.manualCount > 0 ? 'status-warn' : 'status-pass') : 'status-fail';
    const summaryText = lang === 'en'
      ? `Dify DSL Check: ${val.passed ? 'PASS' : 'ERRORS'} (${val.score}/100) · ${res.report.autoCount}/${res.report.totalNodes} nodes auto-converted (${res.report.autoRate}%), ${res.report.manualCount} node(s) require post-import binding.`
      : `导入前 DSL 体检：${val.passed ? '通过' : '存在阻塞错误'}（${val.score}/100 分）· 共 ${res.report.totalNodes} 个节点，${res.report.autoCount} 个自动直转（${res.report.autoRate}%），${res.report.manualCount} 个需导入后人工补绑。`;

    const itemsHtml = res.report.items.map((item) => `
      <li class="finding-item finding-item-${item.status === 'auto' ? 'good' : 'warn'}">
        <strong>${escHtml(item.title)}</strong>
        <span class="badge ${item.status === 'auto' ? 'badge-good' : 'badge-warn'}">${escHtml(item.cozeType)} &rarr; ${escHtml(item.difyType)}</span>
        <div class="muted">${escHtml(item.note)}</div>
      </li>`).join('');

    const valAlerts = [
      ...val.errors.map((e) => `<li class="finding-item finding-item-danger">${escHtml(e)}</li>`),
      ...val.warnings.map((w) => `<li class="finding-item finding-item-warn">${escHtml(w)}</li>`),
    ].join('');

    reportWrap.innerHTML = `
      <div class="status-banner ${bannerClass}"><strong>${escHtml(summaryText)}</strong></div>
      <ul class="findings-list">${valAlerts}${itemsHtml}</ul>
    `;
  }

  function renderCostTable() {
    if (!tbody) return;
    if (!pricingData) {
      tbody.innerHTML = `<tr><td colspan="7" class="muted">${lang === 'en' ? 'Failed to load pricing.json — please refresh.' : '无法加载价格数据，请刷新页面重试。'}</td></tr>`;
      return;
    }
    const inputs = {
      workflows: workflowsInput?.value || 5,
      monthlyRuns: runsInput?.value || 20000,
      currency: currencySelect?.value || (lang === 'en' ? 'USD' : 'CNY'),
      privateOnly: Boolean(privateOnlyCheck?.checked),
    };
    const { results } = comparePlatforms(pricingData, inputs);
    const sym = inputs.currency === 'USD' ? '$' : '¥';
    const monthSuffix = lang === 'en' ? '/mo' : '/月';

    if (chartWrap) {
      chartWrap.innerHTML = renderCostChartSvg(results, lang);
    }

    const manualRow = results.find((r) => r.platformId === 'manual-agency');
    const cheapest = results[0];
    if (kpiManualSave && manualRow && cheapest) {
      const saved = Math.max(0, manualRow.total12m - cheapest.total12m);
      kpiManualSave.textContent = `${sym}${saved.toLocaleString('en-US')}`;
    }

    tbody.innerHTML = results.map((r, idx) => {
      const linkInfo = affiliatesData?.links?.[r.platformId] || { ctaLabel: '查看', ctaLabelEn: 'Open', url: '#', network: 'Direct' };
      const label = lang === 'en' ? linkInfo.ctaLabelEn : linkInfo.ctaLabel;
      const href = safeHref(linkInfo.url);
      const isInternal = href.startsWith('#');
      const isSponsored = !String(linkInfo.network || '').startsWith('Direct');
      const rel = isSponsored ? 'noopener noreferrer nofollow sponsored' : 'noopener noreferrer';
      const attrs = isInternal ? '' : `target="_blank" rel="${rel}"`;
      return `<tr class="${idx === 0 ? 'is-best' : ''}">
        <td><strong>${escHtml(lang === 'en' ? r.nameEn : r.name)}</strong><div class="muted">${escHtml(lang === 'en' ? r.noteEn : r.note)}</div></td>
        <td>${escHtml(lang === 'en' ? r.categoryEn : r.category)}</td>
        <td>${sym}${r.oneTime.toLocaleString('en-US')}</td>
        <td>${sym}${r.monthly.toLocaleString('en-US')}${monthSuffix}</td>
        <td><strong>${sym}${r.total12m.toLocaleString('en-US')}</strong></td>
        <td>${sym}${r.total24m.toLocaleString('en-US')}</td>
        <td><a class="btn btn-secondary btn-sm" href="${escHtml(href)}" ${attrs}>${escHtml(label)}</a></td>
      </tr>`;
    }).join('');
  }

  document.querySelectorAll('[data-sample]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sample = SAMPLE_COZE_WORKFLOWS[btn.dataset.sample];
      if (!sample || !cozeInput) return;
      cozeInput.value = JSON.stringify(sample, null, 2);
      runConversion();
      showToast(lang === 'en' ? 'Sample workflow loaded' : '已载入示例工作流并完成转换');
    });
  });

  if (fileUpload && cozeInput) {
    fileUpload.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        if (file.size > MAX_UPLOAD_BYTES) {
          showToast(lang === 'en' ? 'File too large (max 5 MB)' : '文件超过 5 MB 上限，请精简后重试');
          return;
        }
        const text = await file.text();
        cozeInput.value = text;
        runConversion();
        showToast(lang === 'en' ? 'JSON file loaded locally' : '已在本地载入 JSON 文件');
      } catch {
        showToast(lang === 'en' ? 'Failed to read file' : '读取本地文件失败');
      } finally {
        fileUpload.value = '';
      }
    });
  }

  if (cozeInput) {
    cozeInput.addEventListener('input', debounce(runConversion, 180));
  }
  if (modeSelect) {
    modeSelect.addEventListener('change', runConversion);
  }
  if (providerSelect) {
    providerSelect.addEventListener('change', () => {
      const defModel = PROVIDER_DEFAULT_MODELS[providerSelect.value];
      if (defModel && modelNameInput) {
        modelNameInput.value = defModel;
        userCustomizedModel = true;
      }
      runConversion();
    });
  }
  if (modelNameInput) {
    modelNameInput.addEventListener('input', debounce(() => {
      userCustomizedModel = true;
      runConversion();
    }, 180));
  }

  const copyYamlBtn = document.getElementById('copyYamlBtn');
  if (copyYamlBtn) {
    copyYamlBtn.addEventListener('click', async () => {
      if (!lastResult || !yamlOutput?.textContent) {
        showToast(lang === 'en' ? 'Fix JSON errors first' : '请先输入合法工作流 JSON');
        return;
      }
      try {
        await navigator.clipboard.writeText(yamlOutput.textContent);
        showToast(lang === 'en' ? 'Dify YAML copied' : '已复制 Dify YAML 配置');
      } catch {
        showToast(lang === 'en' ? 'Copy failed' : '复制失败，请手动选中复制');
      }
    });
  }

  const downloadYamlBtn = document.getElementById('downloadYamlBtn');
  if (downloadYamlBtn) {
    downloadYamlBtn.addEventListener('click', () => {
      if (!lastResult) {
        showToast(lang === 'en' ? 'No valid DSL to download' : '暂无可下载的有效 DSL 配置');
        return;
      }
      downloadFile('coze-migrated-dify.yml', lastResult.yamlText, 'text/yaml;charset=utf-8');
    });
  }

  const downloadCsvBtn = document.getElementById('downloadCsvBtn');
  if (downloadCsvBtn) {
    downloadCsvBtn.addEventListener('click', () => {
      if (!lastResult) {
        showToast(lang === 'en' ? 'No audit report available' : '暂无可导出的体检表');
        return;
      }
      downloadFile('coze-to-dify-audit.csv', generateMigrationCsv(lastResult.report), 'text/csv;charset=utf-8');
    });
  }

  const downloadChecklistBtn = document.getElementById('downloadChecklistBtn');
  if (downloadChecklistBtn) {
    downloadChecklistBtn.addEventListener('click', () => {
      if (!lastResult) {
        showToast(lang === 'en' ? 'No checklist available' : '暂无可导出的核对清单');
        return;
      }
      downloadFile('coze-to-dify-checklist.md', generateChecklistMd(lastResult, lang), 'text/markdown;charset=utf-8');
    });
  }

  const downloadBridgeBtn = document.getElementById('downloadBridgeBtn');
  if (downloadBridgeBtn) {
    downloadBridgeBtn.addEventListener('click', () => {
      if (!lastResult) {
        showToast(lang === 'en' ? 'No bridge stub available' : '暂无可导出的桥接代码');
        return;
      }
      downloadFile('coze_plugin_bridge.py', lastResult.bridgeCode, 'text/x-python;charset=utf-8');
    });
  }

  const shareCostBtn = document.getElementById('shareCostBtn');
  if (shareCostBtn) {
    shareCostBtn.addEventListener('click', async () => {
      const qs = serializeParams({
        workflows: workflowsInput?.value,
        monthlyRuns: runsInput?.value,
        currency: currencySelect?.value,
        privateOnly: privateOnlyCheck?.checked,
      });
      const url = `${window.location.origin}${window.location.pathname}?${qs}#calculator`;
      window.history.replaceState(null, '', `?${qs}#calculator`);
      try {
        await navigator.clipboard.writeText(url);
        showToast(lang === 'en' ? 'Scenario link copied' : '已复制算账方案链接');
      } catch {
        showToast(lang === 'en' ? 'URL updated' : '链接已更新');
      }
    });
  }

  const parsedParams = parseParams(window.location.search);
  if (workflowsInput) workflowsInput.value = String(parsedParams.workflows);
  if (runsInput) runsInput.value = String(parsedParams.monthlyRuns);
  if (currencySelect) {
    const hasExplicitCur = new URLSearchParams(window.location.search).has('cur');
    currencySelect.value = hasExplicitCur ? parsedParams.currency : (lang === 'en' ? 'USD' : 'CNY');
  }
  if (privateOnlyCheck) privateOnlyCheck.checked = parsedParams.privateOnly;

  [workflowsInput, runsInput].forEach((el) => {
    if (el) el.addEventListener('input', renderCostTable);
  });
  [currencySelect, privateOnlyCheck].forEach((el) => {
    if (el) el.addEventListener('change', renderCostTable);
  });

  if (cozeInput && !cozeInput.value.trim()) {
    cozeInput.value = JSON.stringify(SAMPLE_COZE_WORKFLOWS.ecommerceCs, null, 2);
  }

  runConversion();
  renderCostTable();
}

initApp();
