// ==========================================================================
// CLEARANCE REPORT: pick an academic year / semester / course / year level, then print it (or save it as PDF),
// or download it as Excel or CSV. The report is built from the clearance logs already loaded on the Clearance Logs page.
// ==========================================================================
const REPORT_YEAR_ORDER = ['1st', '2nd', '3rd', '4th', 'Irregular'];
const REPORT_FIELDS = [
  { id: 'reportAcademicYear', key: 'academicYear', label: 'A.Y.',       pageFilter: 'acadYearFilter' },
  { id: 'reportSemester',     key: 'semester',     label: 'Semester',   pageFilter: 'semesterFilter' },
  { id: 'reportProgram',      key: 'program',      label: 'Course',     pageFilter: 'courseFilterLogs' },
  { id: 'reportYearLevel',    key: 'yearLevel',    label: 'Year level', pageFilter: 'yearFilterLogs' }
];

function logProgress(log) {
  if (log.status !== 'Returned') return 'Not returned';
  return log.verified ? 'Verified' : 'Returned, no photo';
}

function showReportDialog() {
  document.getElementById('reportDialog')?.remove();
  const optionsFor = key => [...new Set(clearanceLogs.map(log => log[key]).filter(Boolean))]
    .sort((a, b) => key === 'yearLevel' ? REPORT_YEAR_ORDER.indexOf(a) - REPORT_YEAR_ORDER.indexOf(b) : b.localeCompare(a));
  const field = f => `<div class="field"><label for="${f.id}">${f.label}</label><select id="${f.id}"><option value="">All</option>` +
    optionsFor(f.key).map(value => `<option value="${escapeHtml(value)}">${escapeHtml(value)}</option>`).join('') + '</select></div>';

  const modal = document.createElement('div');
  modal.id = 'reportDialog';
  modal.className = 'modal';
  modal.innerHTML =
    '<div class="modal-content report-dialog" role="dialog" aria-modal="true" aria-labelledby="reportTitle">' +
      '<h3 id="reportTitle">Clearance report</h3>' +
      '<p class="settings-hint settings-hint-top">Choose what the report covers. Leave a field on All to include everything.</p>' +
      '<div class="report-fields">' + REPORT_FIELDS.map(field).join('') + '</div>' +
      '<div id="reportSummary" class="report-count" aria-live="polite"></div>' +
      '<div class="button-group report-actions">' +
        '<button type="button" class="btn-primary" onclick="runReport(\'print\')">Print / Save as PDF</button>' +
        '<button type="button" class="export-btn" onclick="runReport(\'excel\')">Excel</button>' +
        '<button type="button" class="export-btn" onclick="runReport(\'csv\')">CSV</button>' +
        '<button type="button" class="clear-btn" onclick="closeReportDialog()">Cancel</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(modal);
  REPORT_FIELDS.forEach(f => {
    const select = document.getElementById(f.id);
    select.value = document.getElementById(f.pageFilter)?.value || '';
    select.onchange = updateReportCount;
  });
  modal.style.display = 'flex';
  updateReportCount();
}

function closeReportDialog() {
  document.getElementById('reportDialog')?.remove();
}

function reportChoices() {
  const choices = {};
  REPORT_FIELDS.forEach(f => { choices[f.key] = document.getElementById(f.id).value; });
  return choices;
}

function reportLogs(choices) {
  return clearanceLogs
    .filter(log => REPORT_FIELDS.every(f => !choices[f.key] || log[f.key] === choices[f.key]))
    .sort((a, b) =>
      (a.program || '').localeCompare(b.program || '') ||
      REPORT_YEAR_ORDER.indexOf(a.yearLevel) - REPORT_YEAR_ORDER.indexOf(b.yearLevel) ||
      (a.name || '').localeCompare(b.name || ''));
}

function updateReportCount() {
  const count = reportLogs(reportChoices()).length;
  document.getElementById('reportSummary').textContent = count === 0 ? 'No clearance records match these choices.' : `${count} clearance ${count === 1 ? 'record' : 'records'} in this report.`;
}

function countProgress(logs) {
  const counts = { total: logs.length, notReturned: 0, returned: 0, verified: 0 };
  logs.forEach(log => {
    const progress = logProgress(log);
    if (progress === 'Not returned') counts.notReturned++;
    else if (progress === 'Verified') counts.verified++;
    else counts.returned++;
  });
  return counts;
}

// Groups of one course and year level, in report order.
function reportGroups(logs) {
  const groups = new Map();
  logs.forEach(log => {
    const key = `${log.program}|${log.yearLevel}`;
    if (!groups.has(key)) groups.set(key, { program: log.program, yearLevel: log.yearLevel, logs: [] });
    groups.get(key).logs.push(log);
  });
  return [...groups.values()];
}

const REPORT_HEAD = ['No.', 'ID Number', 'Name', 'Released', 'Received', 'Re-releases', 'Remarks', 'Status'];
function reportRow(log, number) {
  return [number, log.studentNumber, log.name, formatLogDate(log.claimedDate).replace('\n', ' '), formatLogDate(log.returnedDate).replace('\n', ' '),
    log.reReleaseCount || 0, logRemarksText(log), logProgress(log)];
}
const REPORT_SUMMARY_HEAD = ['Course', 'Year level', 'Students', 'Not returned', 'Returned, no photo', 'Verified'];
function reportSummaryRow(program, yearLevel, counts) {
  return [program, yearLevel, counts.total, counts.notReturned, counts.returned, counts.verified];
}

function reportTitleParts(choices) {
  const parts = [];
  if (choices.academicYear) parts.push('A.Y. ' + choices.academicYear);
  if (choices.semester) parts.push(choices.semester + ' Semester');
  if (choices.program) parts.push(getProgramFullName(choices.program) || choices.program);
  if (choices.yearLevel) parts.push(choices.yearLevel + ' Year');
  return parts;
}

function reportFileName(choices, extension) {
  const parts = ['Clearance-Report', ...REPORT_FIELDS.map(f => choices[f.key]).filter(Boolean)];
  return parts.join('_').replace(/[^A-Za-z0-9._-]+/g, '-') + '.' + extension;
}

function reportHtml(choices, logs) {
  const total = countProgress(logs);
  const title = reportTitleParts(choices);
  const summaryRows = reportGroups(logs).map(g => reportSummaryRow(g.program, g.yearLevel, countProgress(g.logs)));
  const cells = row => row.map(cell => `<td>${escapeHtml(String(cell))}</td>`).join('');
  const sections = reportGroups(logs).map(g =>
    `<h3>${escapeHtml(getProgramFullName(g.program) || g.program)} - ${escapeHtml(g.yearLevel)} Year (${g.logs.length})</h3>` +
    `<table><thead><tr>${REPORT_HEAD.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>` +
    g.logs.map((log, i) => `<tr>${cells(reportRow(log, i + 1))}</tr>`).join('') + '</tbody></table>').join('');
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Clearance Report</title><style>
    @page { size: A4 landscape; margin: 14mm; }
    body { font-family: Arial, sans-serif; font-size: 11px; color: #111; }
    .header { text-align: center; margin-bottom: 14px; }
    .header h1 { font-size: 15px; margin: 0 0 4px; } .header h2 { font-size: 13px; margin: 4px 0; } .header p { margin: 2px 0; color: #444; }
    h3 { font-size: 12px; margin: 16px 0 6px; page-break-after: avoid; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 6px; }
    th, td { border: 1px solid #888; padding: 4px 6px; text-align: left; } th { background: #e9edf3; }
    thead { display: table-header-group; } tr { page-break-inside: avoid; }
    .totals { margin: 10px 0; } .totals td, .totals th { text-align: center; }
    .signatures { display: flex; justify-content: space-between; margin-top: 40px; page-break-inside: avoid; }
    .signatures div { width: 30%; text-align: center; border-top: 1px solid #111; padding-top: 4px; }
    .credit { margin-top: 16px; text-align: center; color: #666; font-size: 10px; }
  </style></head><body>
    <div class="header"><h1>St. Mary's College of Meycauayan, Inc.<br>Meycauayan, Bulacan</h1><h2>Clearance Report</h2>
      <p>${escapeHtml(title.length ? title.join(' | ') : 'All records')}</p><p>Generated ${escapeHtml(new Date().toLocaleString('en-US', { timeZone: 'Asia/Manila' }))}</p></div>
    <h3>Summary</h3>
    <table class="totals"><thead><tr>${REPORT_SUMMARY_HEAD.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>
      ${summaryRows.map(row => `<tr>${cells(row)}</tr>`).join('')}
      <tr><th colspan="2">Total</th><th>${total.total}</th><th>${total.notReturned}</th><th>${total.returned}</th><th>${total.verified}</th></tr></tbody></table>
    ${sections}
    <div class="signatures"><div>Prepared by</div><div>Checked by</div><div>Noted by</div></div>
    <div class="credit">${escapeHtml(EXPORT_CREDIT)}</div>
  </body></html>`;
}

function printReport(html) {
  document.getElementById('printFrame')?.remove();
  const iframe = document.createElement('iframe');
  iframe.id = 'printFrame';
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.cssText = 'position:absolute;width:0;height:0;border:0;visibility:hidden;';
  iframe.onload = () => {
    const win = iframe.contentWindow;
    win.onafterprint = () => iframe.remove();
    win.focus();
    win.print();
  };
  iframe.srcdoc = html;
  document.body.appendChild(iframe);
}

function reportCsv(rows) {
  const quote = cell => `"${String(cell).replace(/"/g, '""')}"`;
  return '﻿' + rows.map(row => row.map(quote).join(',')).join('\r\n');
}

async function runReport(format) {
  const choices = reportChoices();
  const logs = reportLogs(choices);
  if (logs.length === 0) {
    showMessageModal('No clearance records match these choices.');
    return;
  }
  closeReportDialog();
  logActivity(`Made a clearance report (${format.toUpperCase()}): ${reportTitleParts(choices).join(', ') || 'all records'}`);

  if (format === 'print') {
    printReport(reportHtml(choices, logs));
    return;
  }
  const details = [['Course', 'Year level', ...REPORT_HEAD]];
  reportGroups(logs).forEach(g => g.logs.forEach((log, i) => details.push([g.program, g.yearLevel, ...reportRow(log, i + 1)])));
  if (format === 'csv') {
    downloadBlob(new Blob([reportCsv(details)], { type: 'text/csv;charset=utf-8' }), reportFileName(choices, 'csv'));
    return;
  }
  await loadXlsx();
  const total = countProgress(logs);
  const summary = [REPORT_SUMMARY_HEAD, ...reportGroups(logs).map(g => reportSummaryRow(g.program, g.yearLevel, countProgress(g.logs))),
    ['Total', '', total.total, total.notReturned, total.returned, total.verified]];
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(summary), 'Summary');
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(details), 'Records');
  const bytes = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  downloadBlob(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), reportFileName(choices, 'xlsx'));
}
