/**
 * 12-month & 24-month Coze replacement hosting & migration cost calculator.
 */

export function clampInt(val, min, max, fallback) {
  if (val === '' || val === null || val === undefined || (typeof val === 'string' && !val.trim())) {
    return fallback;
  }
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

export function calculatePlatformCost(platform, inputs = {}, usdToCny = 7.25) {
  const workflows = clampInt(inputs.workflows, 1, 100, 5);
  const monthlyRuns = clampInt(inputs.monthlyRuns, 1000, 500000, 20000);
  const currency = inputs.currency === 'USD' ? 'USD' : 'CNY';

  const apiMonthlyCny = (monthlyRuns / 1000) * (platform.apiPer1kRunsCny || 0);
  const monthlyCny = (platform.baseMonthlyCny || 0) + apiMonthlyCny;
  const oneTimeCny = (platform.oneTimePerWorkflowCny || 0) * workflows;
  const total12mCny = oneTimeCny + monthlyCny * 12;
  const total24mCny = oneTimeCny + monthlyCny * 24;

  const divisor = currency === 'USD' ? usdToCny : 1;

  return {
    platformId: platform.id,
    name: platform.name,
    nameEn: platform.nameEn,
    category: platform.category,
    categoryEn: platform.categoryEn,
    supportsPrivateData: Boolean(platform.supportsPrivateData),
    note: platform.note,
    noteEn: platform.noteEn,
    currency,
    oneTime: Math.round(oneTimeCny / divisor),
    monthly: Math.round(monthlyCny / divisor),
    total12m: Math.round(total12mCny / divisor),
    total24m: Math.round(total24mCny / divisor),
  };
}

export function comparePlatforms(pricingData, inputs = {}) {
  const normalized = {
    workflows: clampInt(inputs.workflows, 1, 100, 5),
    monthlyRuns: clampInt(inputs.monthlyRuns, 1000, 500000, 20000),
    currency: inputs.currency === 'USD' ? 'USD' : 'CNY',
    privateOnly: Boolean(inputs.privateOnly),
  };

  let results = Object.values(pricingData.platforms).map((p) =>
    calculatePlatformCost(p, normalized, pricingData.usdToCny || 7.25)
  );
  if (normalized.privateOnly) {
    results = results.filter((r) => r.supportsPrivateData);
  }
  results.sort((a, b) => a.total12m - b.total12m || a.total24m - b.total24m);

  return { inputs: normalized, results };
}

export function serializeParams(inputs) {
  const p = new URLSearchParams();
  p.set('wf', String(clampInt(inputs.workflows, 1, 100, 5)));
  p.set('runs', String(clampInt(inputs.monthlyRuns, 1000, 500000, 20000)));
  p.set('cur', inputs.currency === 'USD' ? 'USD' : 'CNY');
  p.set('priv', inputs.privateOnly ? '1' : '0');
  return p.toString();
}

export function parseParams(search) {
  const p = new URLSearchParams(search || '');
  const rawCur = String(p.get('cur') ?? '').trim().toUpperCase();
  return {
    workflows: clampInt(p.get('wf') ?? 5, 1, 100, 5),
    monthlyRuns: clampInt(p.get('runs') ?? 20000, 1000, 500000, 20000),
    currency: rawCur === 'USD' ? 'USD' : 'CNY',
    privateOnly: p.get('priv') === '1',
  };
}
