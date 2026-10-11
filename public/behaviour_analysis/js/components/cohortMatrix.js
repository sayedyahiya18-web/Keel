/**
 * Interactive Cohort Retention Heatmap Matrix
 */

export function renderCohortMatrix(container, cohortData) {
  if (!container || !cohortData) return;
  container.innerHTML = '';

  const { headers = [], matrix = [] } = cohortData;

  const tableWrapper = document.createElement('div');
  tableWrapper.className = 'cohort-table-wrapper';

  const table = document.createElement('table');
  table.className = 'cohort-table';

  // Table Header
  let theadHtml = '<thead><tr>';
  headers.forEach((h, idx) => {
    const isLabel = idx < 2;
    theadHtml += `<th class="${isLabel ? 'cohort-label-col' : ''}">${h}</th>`;
  });
  theadHtml += '</tr></thead>';

  // Helper for color ramp
  const getHeatBg = (val) => {
    if (val === null || val === undefined) return 'cohort-cell-empty';
    if (val >= 90) return 'background: #ea580c; color: #ffffff;';
    if (val >= 70) return 'background: #d97706; color: #ffffff;';
    if (val >= 55) return 'background: #b45309; color: #ffffff;';
    if (val >= 42) return 'background: #92400e; color: #fde68a;';
    if (val >= 30) return 'background: #78350f; color: #fcd34d;';
    if (val >= 22) return 'background: #451a03; color: #fef3c7;';
    return 'background: #232733; color: #94a3b8;';
  };

  // Table Body
  let tbodyHtml = '<tbody>';
  matrix.forEach((row) => {
    tbodyHtml += '<tr>';
    // Cohort label
    tbodyHtml += `<td class="cohort-cell-label">${row.label}</td>`;
    // Users size
    tbodyHtml += `<td class="cohort-cell-size">${row.users}</td>`;

    // Retention cells
    row.values.forEach((val, colIdx) => {
      if (val === null) {
        tbodyHtml += `<td class="cohort-cell-empty">-</td>`;
      } else {
        const style = getHeatBg(val);
        tbodyHtml += `
          <td
            style="${style}"
            class="cohort-heat-cell"
            data-cohort="${row.label}"
            data-week="W${colIdx}"
            data-retention="${val}%"
            data-users="${row.users}"
            title="${row.label} • Week ${colIdx}: ${val}% retention"
          >
            ${val}%
          </td>
        `;
      }
    });

    tbodyHtml += '</tr>';
  });
  tbodyHtml += '</tbody>';

  table.innerHTML = theadHtml + tbodyHtml;
  tableWrapper.appendChild(table);
  container.appendChild(tableWrapper);
}
