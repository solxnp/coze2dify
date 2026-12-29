/**
 * Pure SVG horizontal bar chart for 12-month Coze migration hosting costs.
 */

function escXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderCostChartSvg(results, lang = 'zh') {
  if (!Array.isArray(results) || results.length === 0) return '';
  const maxVal = Math.max(100, ...results.map((r) => r.total12m));
  const rowH = 44;
  const topPad = 14;
  const height = topPad + results.length * rowH + 14;
  const labelW = 285;
  const barMaxW = 420;
  const svgW = labelW + barMaxW + 155;

  const rows = results.map((r, idx) => {
    const y = topPad + idx * rowH;
    const barW = Math.max(10, Math.round((r.total12m / maxVal) * barMaxW));
    const fill = idx === 0 ? '#059669' : r.platformId === 'manual-agency' ? '#dc2626' : '#0284c7';
    const sym = r.currency === 'USD' ? '$' : '¥';
    const displayName = lang === 'en' ? r.nameEn : r.name;
    const maxChars = lang === 'en' ? 32 : 18;
    const shortName = displayName.length > maxChars ? `${displayName.slice(0, maxChars - 1).trimEnd()}…` : displayName;
    const unit = lang === 'en' ? '/ 12m' : '/ 年';
    const label = `${sym}${r.total12m.toLocaleString('en-US')} ${unit}`;
    return `
      <g transform="translate(0, ${y})">
        <text x="0" y="21" font-size="13" font-weight="600" fill="#0f172a">${escXml(shortName)}</text>
        <rect x="${labelW}" y="6" width="${barW}" height="22" rx="5" fill="${fill}" />
        <text x="${labelW + barW + 10}" y="22" font-size="13" font-weight="700" fill="#0f172a">${escXml(label)}</text>
      </g>`;
  }).join('');

  return `<svg class="svg-chart" viewBox="0 0 ${svgW} ${height}" role="img" aria-label="12-month Coze replacement cost comparison">${rows}</svg>`;
}
