/* Reports & Analytics */
(function () {

  const VarianceBar = ({ label, planned, actual, onClick }) => {
    const variance = actual - planned;
    const pct = planned ? ((variance/planned)*100).toFixed(1) : '0.0';
    const over = variance > 0;
    const maxSpan = 40;
    const barPct = Math.min(maxSpan, Math.abs(parseFloat(pct)));
    return (
      <div onClick={onClick} style={{ display: 'grid', gridTemplateColumns: '150px 1fr 100px', gap: 12, alignItems: 'center', padding: '8px 0', cursor: onClick ? 'pointer' : 'default' }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--arsela-navy)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</div>
        <div style={{ position: 'relative', height: 18 }}>
          <div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 1, background: 'var(--arsela-border-strong)' }}/>
          <div style={{
            position: 'absolute', top: 0, bottom: 0,
            left: over ? '50%' : `${50 - barPct}%`,
            width: `${barPct}%`,
            background: over ? 'linear-gradient(90deg, #EF4444, #F87171)' : 'linear-gradient(90deg, #16A34A, #22C55E)',
            borderRadius: 4,
          }}/>
        </div>
        <div className="arsela-num" style={{ textAlign: 'right', fontSize: 13, fontWeight: 700, color: over ? 'var(--arsela-danger)' : 'var(--arsela-success)' }}>
          {over ? '+' : ''}{pct}%
        </div>
      </div>
    );
  };

  const TrendChart = ({ budgets }) => {
    const w = 660, h = 220, pad = { l: 44, r: 20, t: 20, b: 30 };
    const labels = (() => {
      const all = ['Jul','Aug','Sep','Oct','Nov','Dec','Jan','Feb','Mar','Apr','May','Jun'];
      const idx = all.indexOf(window.Store.today().toLocaleDateString('en-AU', { month: 'short' }));
      const end = idx === -1 ? all.length - 1 : idx;
      const start = Math.max(0, end - 6);
      return all.slice(start, end + 1);
    })();
    if (!budgets || budgets.length === 0) {
      return (
        <div style={{ height: h, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <ArsEmpty icon={<IconChart size={22}/>} title="No spend data yet" body="Add budgets to see the actual vs forecast trend here." action={<ArsButton size="sm" icon={<IconPlus size={14}/>} onClick={() => window.Router.go('/budgets/new')}>New Budget</ArsButton>}/>
        </div>
      );
    }
    // No month-by-month history exists in the data model yet, so the
    // trend is shown as a flat line at the current live total — it will
    // start showing real month-to-month movement once actuals accrue
    // across multiple periods.
    const totalAllocatedM = budgets.reduce((a, b) => a + (b.allocated || 0), 0) / 1e6;
    const totalSpentM = budgets.reduce((a, b) => a + (b.reconciled ? (b.spent || 0) : 0), 0) / 1e6;
    const totalForecastM = budgets.reduce((a, b) => a + (b.forecastFinal || b.spent || 0), 0) / 1e6;
    const s1 = labels.map(() => totalSpentM);
    const s2 = labels.map(() => totalForecastM || totalAllocatedM);
    const max = Math.max(10, Math.max(totalAllocatedM, totalForecastM, totalSpentM) * 1.3);
    const ticks = [0, max / 3, (max * 2) / 3, max];
    const xFor = i => pad.l + (w - pad.l - pad.r) * (i / (labels.length - 1));
    const yFor = v => pad.t + (h - pad.t - pad.b) * (1 - v/max);
    const line = pts => pts.map((v,i)=>`${i===0?'M':'L'} ${xFor(i)} ${yFor(v)}`).join(' ');
    const area = pts => `M ${xFor(0)} ${yFor(0)} ${pts.map((v,i)=>`L ${xFor(i)} ${yFor(v)}`).join(' ')} L ${xFor(pts.length-1)} ${yFor(0)} Z`;
    return (
      <svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`} style={{ display: 'block' }}>
        <defs>
          <linearGradient id="tealArea" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#00A896" stopOpacity="0.22"/><stop offset="1" stopColor="#00A896" stopOpacity="0"/></linearGradient>
          <linearGradient id="blueArea" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#1343CB" stopOpacity="0.22"/><stop offset="1" stopColor="#1343CB" stopOpacity="0"/></linearGradient>
        </defs>
        {ticks.map(v=>(
          <g key={v}>
            <line x1={pad.l} x2={w-pad.r} y1={yFor(v)} y2={yFor(v)} stroke="#EEF1F6"/>
            <text x={pad.l-8} y={yFor(v)+4} fontSize="10" fill="#8492A6" textAnchor="end" fontWeight="600">{curLabel(v)}</text>
          </g>
        ))}
        <path d={area(s1)} fill="url(#blueArea)"/>
        <path d={line(s1)} stroke="#1343CB" strokeWidth="2.4" fill="none"/>
        <path d={line(s2)} stroke="#00A896" strokeWidth="2.4" fill="none" strokeDasharray="0"/>
        {s1.map((v,i)=><circle key={i} cx={xFor(i)} cy={yFor(v)} r="3.5" fill="#fff" stroke="#1343CB" strokeWidth="2"/>)}
        {s2.map((v,i)=><circle key={i} cx={xFor(i)} cy={yFor(v)} r="3.5" fill="#fff" stroke="#00A896" strokeWidth="2"/>)}
        {labels.map((m,i)=><text key={i} x={xFor(i)} y={h-10} fontSize="10.5" fill="#5B6B82" textAnchor="middle" fontWeight="600">{m}</text>)}
      </svg>
    );
  };

  const HeatmapCell = ({ v, onClick }) => {
    const c = v >= 100 ? '#EF4444' : v >= 90 ? '#F59E0B' : v >= 75 ? '#5B9EFF' : v >= 50 ? '#B9CBFF' : '#EEF1F6';
    const fg = v >= 75 ? '#fff' : v >= 50 ? '#001F3D' : '#8492A6';
    return (
      <div onClick={onClick} style={{
        background: c, color: fg, height: 34, borderRadius: 4,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 11.5, fontWeight: 700, cursor: onClick ? 'pointer' : 'default',
      }}>{v}%</div>
    );
  };

  /* ---- Task #14/#15 shared helpers (client ask, 2026-09-21): "import 1
     year details or ranging 4 months... organise the numbers by months
     and years and make comparisons" + the 5-page structured Director's
     Report PDF spec. All pure functions of window.Store, so they can be
     called from both the on-screen comparison table and the PDF export
     without duplicating logic. ---- */

  /** ---- Director feedback 2026-09-24, Item 2 (Critical): "The page is
   *  labelled September, but figures come from July or August, and the
   *  bank reconciliation is dated 22 July... Put an 'as at' date beside
   *  every figure. Do not show old figures as September results."
   *  Root cause: xero(type)/xeroImportForMonth already returns
   *  isExactMonth (true/false) per report type, but the ONLY place that
   *  was ever surfaced was one aggregate "some figures carried forward"
   *  banner — a director looking at any single number (e.g. the bank
   *  balance tile) had no way to tell whether THAT figure was actually
   *  September's or a stale carry-forward. asAtLabel(rec) returns a
   *  short, always-present string ("as at Sept 2026" or "as at Aug 2026
   *  — carried forward, no Sept import on file") to render directly next
   *  to every Xero-backed figure, both on-screen and in the PDF. */
  function asAtLabel(rec) {
    if (!rec) return null;
    // 2026-11-28 fix: for the "as at" report types (Balance Sheet, Trial
    // Balance, Aged Receivables/Payables, Bank Reconciliation —
    // ASAT_TYPES in DataImportsScreen.js) the stored `period` label is
    // ALREADY auto-generated as "As at DD Mon YYYY" (see defaultPeriodFor
    // there). Prepending another "as at" in front of it produced the
    // visible "as at As at ..." duplication reported by the user. Strip
    // any leading "As at "/"As of " the period already carries (same
    // pattern Store.monthKeyOf uses) before adding our own.
    const period = (rec.period || 'unknown date').trim().replace(/^as\s+(at|of)\s+/i, '');
    return rec.isExactMonth === false ? `as at ${period} — carried forward` : `as at ${period}`;
  }
  /** Short inline badge-style tone for asAtLabel — 'warning' whenever
   *  the figure is a carried-forward (non-exact-month) snapshot, so a
   *  stale figure is visually flagged everywhere it appears, not just
   *  inside the one aggregate banner. */
  function asAtTone(rec) {
    return (rec && rec.isExactMonth === false) ? 'var(--arsela-warning, #B4740A)' : 'var(--arsela-text-muted)';
  }

  /** "YYYY-07" for the first month of the fiscal year containing
   *  `monthKey` ("YYYY-MM") — Arsela's FY starts 1 July, via the single
   *  source of truth window.Store.fyStartDate (never hardcoded here). */
  function fyStartKeyForMonthKey(monthKey) {
    if (!monthKey) return null;
    const [y, m] = monthKey.split('-').map(Number);
    if (!y || !m) return null;
    const fyStart = window.Store.fyStartDate(new Date(y, m - 1, 1));
    return `${fyStart.getFullYear()}-07`;
  }
  /** Every month (ascending, oldest first) that has an EXACT Xero import
   *  snapshot for `type` — deliberately excludes carried-forward months
   *  (xeroImportForMonth's isExactMonth: false) so a comparison table
   *  never repeats the same figure across several months just because
   *  only one of them was actually imported. */
  function exactMonthlySeries(type) {
    const months = window.Store.xeroImportMonths ? window.Store.xeroImportMonths() : [];
    const asc = [...months].sort((a, b) => a.key.localeCompare(b.key));
    return asc.map((m) => {
      const rec = window.Store.xeroImportForMonth(type, m.key);
      return (rec && rec.isExactMonth) ? { key: m.key, label: m.label, rec } : null;
    }).filter(Boolean);
  }
  /** Subset of exactMonthlySeries scoped to the current fiscal year, from
   *  July through the selected `monthKey` — feeds Page 3 of the 5-page
   *  Director's Report PDF ("Monthly period comparisons... starting
   *  from July"). */
  function fyMonthlySeries(type, monthKey) {
    const fyStartKey = fyStartKeyForMonthKey(monthKey);
    if (!fyStartKey) return [];
    return exactMonthlySeries(type).filter((m) => m.key >= fyStartKey && (!monthKey || m.key <= monthKey));
  }
  /** Builds a two-column (this-period vs comparison-period) account-level
   *  statement table for P&L/Balance Sheet-shaped schemas: groups rows by
   *  `classifications` (in the given order) with a bold section header
   *  and a bold subtotal row per group, matching prior-period rows by
   *  account name. Returns { rows, boldIdx } ready for jsPDF-autoTable's
   *  body + didParseCell bolding. Used by both Page 2 (P&L) and Page 5
   *  (Balance Sheet) of the structured PDF. */
  function buildStatementRows(curRec, priorRec, classifications, valueField) {
    const curRows = (curRec && curRec.rows) || [];
    const priorRows = (priorRec && priorRec.rows) || [];
    const priorByKey = {};
    priorRows.forEach((r) => { priorByKey[(r.account || '').trim().toLowerCase()] = r; });
    const rows = [];
    const boldIdx = [];
    classifications.forEach((cls) => {
      const rowsForCls = curRows.filter((r) => r.classification === cls);
      if (!rowsForCls.length) return;
      boldIdx.push(rows.length);
      rows.push({ account: cls.toUpperCase(), current: null, prior: null, isHeader: true });
      let curSum = 0, priorSum = 0, anyPrior = false;
      rowsForCls.forEach((r) => {
        const p = priorByKey[(r.account || '').trim().toLowerCase()];
        const curVal = Number(r[valueField]) || 0;
        const priorVal = p ? (Number(p[valueField]) || 0) : null;
        curSum += curVal;
        if (priorVal != null) { priorSum += priorVal; anyPrior = true; }
        rows.push({ account: '   ' + r.account, current: curVal, prior: priorVal });
      });
      boldIdx.push(rows.length);
      rows.push({ account: `Total ${cls}`, current: curSum, prior: anyPrior ? priorSum : null });
    });
    return { rows, boldIdx };
  }

  /** ---- Director feedback 2026-09-24, Item 6 (High): "'Enough to cover
   *  our expenses? Yes' appears to rely on the A$30.8K July bank
   *  balance... Compare current cash plus confirmed funding against
   *  dated upcoming payroll, super, tax and other payments. Show the
   *  funding gap and the date cash runs short."
   *
   *  Root cause: the old `canCoverExpenses` was a single point-in-time
   *  snapshot comparison (cash > 0, or AR+cash >= AP) with no dates and
   *  no forward projection — it could be "Yes" purely because a bank
   *  balance imported weeks ago happened to be positive that day, with
   *  no visibility into payroll/super/tax due before the NEXT bank
   *  import. This builds a real week-by-week cash projection over the
   *  next ~13 weeks from: opening cash (latest Bank Summary), confirmed
   *  funding (Aged Receivables + any known financing inflow), and DATED
   *  committed outflows (payroll/super drawn from the latest P&L's
   *  monthly run-rate, spread across paydates + Aged Payables due
   *  dates when available). Returns null (not answerable) only when
   *  there's no cash figure to start from at all. */
  function buildFundingGapProjection({ latestBSum, latestPL, latestAP, latestAR, reportMonthDate }) {
    const openingCash = latestBSum && latestBSum.totals ? latestBSum.totals.totalClosing : null;
    if (openingCash == null) return null;
    const asOfDate = latestBSum && latestBSum.period ? latestBSum.period : null;
    const wagesLine = latestPL ? (latestPL.rows || []).find((r) => /wages|salaries/i.test(r.account || '')) : null;
    const superLine = latestPL ? (latestPL.rows || []).find((r) => /superannuation/i.test(r.account || '')) : null;
    const monthlyWages = wagesLine ? Number(wagesLine.ytd) || 0 : 0;
    const monthlySuper = superLine ? Number(superLine.ytd) || 0 : 0;
    // Weekly committed outflow — payroll is typically weekly/fortnightly
    // in practice, but the only figure this app actually holds is a
    // MONTHLY P&L line, so it is spread evenly across ~4.33 weeks/month.
    // This is explicitly labelled as an estimate, never presented as a
    // real payroll-system schedule.
    const weeklyPayroll = monthlyWages / 4.33;
    const weeklySuper = monthlySuper / 4.33;
    // Aged Payables (confirmed amount already owed, not yet paid) is
    // due IMMEDIATELY (week 0) rather than spread — it's a real,
    // already-incurred obligation, not a run-rate estimate.
    const apDueNow = latestAP && latestAP.totals ? (latestAP.totals.totalOutstanding || 0) : 0;
    // Confirmed funding: Aged Receivables (money owed TO Arsela,
    // expected to convert to cash) — spread evenly across the ~13-week
    // window as a simple assumption, clearly labelled.
    const arExpected = latestAR && latestAR.totals ? (latestAR.totals.totalOutstanding || 0) : 0;
    const weeklyReceipts = arExpected / 13;
    const weeks = [];
    let running = openingCash;
    let lowPointWeek = 0, lowPoint = openingCash, shortfallWeek = null;
    for (let w = 1; w <= 13; w++) {
      const outflow = weeklyPayroll + weeklySuper + (w === 1 ? apDueNow : 0);
      const inflow = weeklyReceipts;
      running = running + inflow - outflow;
      weeks.push({ week: w, cash: running, outflow, inflow });
      if (running < lowPoint) { lowPoint = running; lowPointWeek = w; }
      if (running < 0 && shortfallWeek == null) shortfallWeek = w;
    }
    const weekDate = (w) => {
      const base = reportMonthDate ? new Date(reportMonthDate) : new Date();
      const d = new Date(base);
      d.setDate(d.getDate() + w * 7);
      return d;
    };
    const fmtWeekDate = (w) => weekDate(w).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });
    return {
      openingCash, asOfDate, weeks,
      lowPoint, lowPointDate: fmtWeekDate(lowPointWeek), lowPointWeek,
      shortfallDate: shortfallWeek != null ? fmtWeekDate(shortfallWeek) : null, shortfallWeek,
      weeklyPayroll, weeklySuper, apDueNow, weeklyReceipts,
      hasPayrollData: monthlyWages > 0 || monthlySuper > 0,
      hasFundingInputs: latestPL != null,
    };
  }

  /** ---- Month-by-month comparison (client ask, 2026-09-21): "organise
   *  the numbers by months and years and make comparisons as well" — a
   *  standalone card on the Director's Report screen showing every month
   *  that has an exact Xero import on file for Profit & Loss and Balance
   *  Sheet, side by side, oldest to newest. Independent of the month
   *  picker (it always shows every available month, not just the one
   *  currently selected) so a director can see the trend at a glance. ---- */
  const MonthlyTrendSection = () => {
    const plSeries = exactMonthlySeries('profitAndLoss');
    const bsSeries = exactMonthlySeries('balanceSheet');
    const plMetrics = [
      ['Revenue', (t) => t.totalRevenueYTD || 0, false],
      ['Cost of Sales', (t) => t.totalCostOfSalesYTD || 0, false],
      ['Gross Profit', (t) => t.grossProfitYTD || 0, true],
      ['Total Expenses', (t) => t.totalExpenseYTD || 0, false],
      ['Net Profit / (Loss)', (t) => t.netProfitYTD || 0, true],
    ];
    const bsMetrics = [
      ['Total Assets', (t) => t.totalAssets || 0, false],
      ['Total Liabilities', (t) => t.totalLiabilities || 0, false],
      ['Total Equity', (t) => t.totalEquity || 0, false],
      ['Working Capital', (t) => t.workingCapital || 0, true],
    ];
    const renderTable = (series, metrics, emptyBody) => {
      if (series.length < 2) {
        return (
          <ArsEmpty icon={<IconTrend size={20}/>} title="Not enough months to compare yet" body={emptyBody}
            action={<ArsButton size="sm" icon={<IconPlus size={14}/>} onClick={() => window.Router.go('/dataimports')}>Import a report</ArsButton>}
          />
        );
      }
      return (
        <div className="coplan-scrollx">
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, minWidth: 480 }}>
            <thead>
              <tr style={{ textAlign: 'left', color: 'var(--arsela-text-muted)', fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.4 }}>
                <th style={{ padding: '8px 12px' }}>Metric</th>
                {series.map((m) => <th key={m.key} style={{ padding: '8px 12px', textAlign: 'right' }}>{m.label}</th>)}
              </tr>
            </thead>
            <tbody>
              {metrics.map(([label, fn, bold]) => (
                <tr key={label} style={{ borderTop: '1px solid var(--arsela-border)' }}>
                  <td style={{ padding: '8px 12px', fontWeight: bold ? 700 : 500, color: 'var(--arsela-navy)' }}>{label}</td>
                  {series.map((m) => {
                    const v = fn(m.rec.totals || {});
                    return <td key={m.key} className="arsela-num" style={{ padding: '8px 12px', textAlign: 'right', fontWeight: bold ? 700 : 500, color: bold && v < 0 ? 'var(--danger)' : 'var(--arsela-navy)' }}>{fmtAUD(v, { compact: true })}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    };
    return (
      <ArsCard style={{ marginBottom: 20 }}>
        <ArsSectionHeader title="Month-by-month comparison" subtitle={'Every month with an exact Xero import on file, oldest to newest ' + '\u2014' + ' import a multi-month export from Data Imports to fill in more months'}/>
        <div style={{ marginBottom: 18 }}>
          <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--arsela-navy)', marginBottom: 8 }}>Profit &amp; Loss</div>
          {renderTable(plSeries, plMetrics, 'Import Profit & Loss for at least two different months (or a Xero "compare with previous periods" export) to see a trend here.')}
        </div>
        <div>
          <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--arsela-navy)', marginBottom: 8 }}>Balance Sheet</div>
          {renderTable(bsSeries, bsMetrics, 'Import a Balance Sheet for at least two different months to see a trend here.')}
        </div>
      </ArsCard>
    );
  };

  /* ---- Monthly Director's Report — pulls live figures straight out of
     window.Store (budgets, approvals, expenses, CAPEX, cash flow) into a
     single-page executive summary. "Export PDF" renders it with jsPDF +
     autoTable client-side (no backend — Cloudflare Pages is static),
     "Export CSV" uses the same exportRowsToCSV pattern as every other
     screen. This is a real, data-driven report, not a static template. ---- */
  const DirectorsReportScreen = ({ s, monthKey }) => {
    // Holds { url, fileName } for the in-app Management Accounts PDF
    // preview (see exportManagementAccountsPDF below) — null when no
    // preview is open. The director must be able to view the report
    // before it ever downloads to disk.
    const [mgmtPdfPreview, setMgmtPdfPreview] = React.useState(null);
    // ---- Client ask (2026-09-21): "director report - should be able to
    // select by month". Every Xero-import-backed figure in this report
    // (the three questions, Xero control checks, ledger activity) is
    // pulled through `xero(type)` below instead of calling
    // window.Store.latestXeroImport(type) directly, so the WHOLE report
    // can be pointed at any month that has Xero data via the month
    // picker in the parent ReportsScreen's top bar. When `monthKey` is
    // the current/latest month (the default) this behaves exactly as
    // before. When an EXACT snapshot for the selected month doesn't
    // exist, the most recent PRIOR snapshot is carried forward
    // (isExactMonth: false) — same convention Xero itself uses for a
    // month with no new close — and the UI below flags this so a
    // director never mistakes a carried-forward figure for a fresh one.
    // NOTE: budgets/approvals/CAPEX/cash-flow-scenario sections further
    // down are intentionally NOT month-filtered — the Budgets module
    // has no per-month history in its data model (it tracks a single
    // live "as of now" position per line), so those sections always
    // show the current live position regardless of the month selected.
    const xero = (type) => (window.Store.xeroImportForMonth ? window.Store.xeroImportForMonth(type, monthKey) : (window.Store.latestXeroImport ? window.Store.latestXeroImport(type) : null));
    const budgets = s.budgets || [];
    const approvals = s.approvals || [];
    const expenses = s.expenses || [];
    const capexProjects = s.capexProjects || [];
    const cashFlowScenarios = s.cashFlowScenarios || [];
    const activeScenario = cashFlowScenarios.find((sc) => sc.active) || {};

    const totalAllocated = budgets.reduce((a, b) => a + (b.allocated || 0), 0);
    // "Spent" here is deliberately RECONCILED Xero actuals only, per the
    // build rule: "Only reconciled Xero amounts are classified as
    // actuals." Committed (approved-but-unposted) is tracked separately
    // so the two bases are never silently combined.
    const totalSpent = budgets.reduce((a, b) => a + (b.reconciled ? (b.spent || 0) : 0), 0);
    const totalCommitted = budgets.reduce((a, b) => a + (b.committed || 0), 0);
    const totalForecastFinal = budgets.reduce((a, b) => a + (b.forecastFinal || b.spent || 0), 0);
    const burnPct = totalAllocated > 0 ? (totalSpent / totalAllocated) * 100 : 0;
    const fyPct = window.Store.fyProgressPct();
    const budgetToDate = totalAllocated * fyPct;
    const varianceToDate = totalSpent - budgetToDate;
    const unreconciledBudgets = budgets.filter((b) => !b.reconciled);
    // 2026-11-28 fix ("last import date not reflected correctly"): this
    // used to reduce `budgets[].actualsThrough`, a field nothing in the
    // app ever writes to (always null) — every "reconciled through —"
    // banner/PDF line stayed blank even with real Xero imports on file.
    // Store.latestXeroImportDate() is the real most-recent `importedAt`
    // across every imported Xero report type (set by addXeroImport()).
    const latestActualsThroughRaw = window.Store.latestXeroImportDate ? window.Store.latestXeroImportDate() : null;
    const latestActualsThrough = latestActualsThroughRaw ? new Date(latestActualsThroughRaw).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }) : null;

    // ---- 2026-08-30 fix: `unreconciledBudgets`/`latestActualsThrough`
    // above are purely INTERNAL-BUDGET-MODULE signals — a client who
    // has imported real Xero reports but never created a Budget entry
    // sees "0 of 0 pending" here while the Bank Reconciliation control
    // check further down correctly shows real unreconciled items. That
    // is a genuine sync gap the client flagged ("make sure everything
    // is link and sync correctly"), so the preliminary banner and the
    // Executive Summary's reconciliation tile below now ALSO fold in
    // the real imported Bank Reconciliation figure (computed from
    // `latestBR`/`brTotals`, declared further below) so the two never
    // contradict each other. Declared here as `let` and assigned after
    // `brTotals` exists.
    const overBudget = budgets.filter((b) => b.status === 'over');
    const pendingApprovals = approvals.filter((a) => a.status === 'pending');
    const urgentApprovals = pendingApprovals.filter((a) => a.urgent);
    const pendingApprovalValue = pendingApprovals.reduce((a, b) => a + b.amount, 0);
    const pendingExpenses = expenses.filter((e) => e.status === 'pending');
    // Unposted expenses: approved by a manager but not yet posted in Xero
    // (so not in "Spent" above) — a data-limitation the report must flag.
    const unpostedExpenses = expenses.filter((e) => e.approvalStatus === 'approved' && e.xeroStatus !== 'posted');

    // CAPEX exposure — `committed` is the total contracted value and
    // ALREADY INCLUDES `spent` (see store.js seedCapex comment), so total
    // exposure against approval is `committed`, never committed + spent.
    const capexApproved = capexProjects.reduce((a, c) => a + c.approved, 0);
    const capexCommitted = capexProjects.reduce((a, c) => a + c.committed, 0);
    const capexSpent = capexProjects.reduce((a, c) => a + (c.paidActuals != null ? c.paidActuals : c.spent), 0);

    // ---- Client ask (2026-08-19): the Director's Report must explicitly
    // and clearly answer three questions using REAL imported Xero data
    // where available, not the budget/CAPEX proxy alone:
    //   1. Where's the money coming from (revenue/funding sources)
    //   2. Do we have enough to cover our expenses (liquidity/coverage)
    //   3. Are we solvent (assets vs liabilities)
    // Each pulls from the latest Xero Data Imports snapshot for its
    // report type and shows an honest empty state until that report has
    // been imported at least once — no fabricated numbers.
    const latestPL = xero('profitAndLoss');
    const latestBS = xero('balanceSheet');
    const latestAR = xero('agedReceivables');
    const latestAP = xero('agedPayables');
    const latestCFA = xero('cashFlowActuals');
    // ---- 2026-08-26 fix: the report above only ever read 5 of the 10
    // Xero report types the Data Imports hub actually supports, so
    // anything imported as Account Transactions / Bank Summary / Bank
    // Reconciliation / General Ledger / Trial Balance never showed up
    // anywhere outside the hub itself — the direct cause of "why isn't
    // my import reflected in the Director's Report". These five extra
    // pulls, plus the completeness banner and activity cards further
    // below, close that gap so every imported Xero report is surfaced
    // here automatically, with no re-entry required.
    const latestAT = xero('accountTransactions');
    const latestBSum = xero('bankSummary');
    const latestBR = xero('bankReconciliation');
    const latestGL = xero('generalLedger');
    const latestTB = xero('trialBalance');
    // Item 7 (director feedback, 2026-09-24): Arsela is funded by
    // shareholder/group loans, not trading revenue, so it has no
    // customer/supplier ledger balances — Aged Receivables/Payables
    // will legitimately NEVER be imported. When flagged as a cost
    // centre, those two report types are excluded from the "missing
    // Xero imports" completeness banner entirely (so the app stops
    // repeatedly asking for them) and every AR/AP figure below renders
    // "Not applicable" instead of "Not imported" wherever it's shown.
    const isCostCentre = window.Store.isCostCentre ? window.Store.isCostCentre() : false;
    const arApNotApplicableLabel = 'Not applicable (cost centre)';
    // 2026-11-28 fix: now calls the SAME Store.effectiveXeroReportTypes()
    // helper Data Imports uses, so "X of Y Xero report types imported"
    // can never show a different Y on this screen than on Data Imports
    // for the exact same set of completed imports.
    const xeroTypeList = window.Store.effectiveXeroReportTypes ? window.Store.effectiveXeroReportTypes() : (window.Store.xeroReportTypes ? window.Store.xeroReportTypes() : []);
    const xeroStatus = xeroTypeList.map((t) => ({ ...t, latest: xero(t.key) }));
    // True if ANY Xero-backed figure shown above was carried forward
    // from a prior month rather than being an exact match for the
    // selected month — drives the "carried forward" banner in the JSX.
    const anyCarriedForward = [latestPL, latestBS, latestAR, latestAP, latestCFA, latestAT, latestBSum, latestBR, latestGL, latestTB]
      .some((rec) => rec && rec.isExactMonth === false);
    const xeroImportedCount = xeroStatus.filter((t) => t.latest).length;
    const xeroMissing = xeroStatus.filter((t) => !t.latest);
    // Real bank cash position (Bank Summary) — when available this
    // REPLACES the budget-derived cash-flow-model proxy for "cash on
    // hand" in Q2 below, since it is the client's actual Xero bank
    // balance rather than a forecast.
    const bankTotalClosing = latestBSum && latestBSum.totals ? latestBSum.totals.totalClosing : null;
    const hasBankSummary = bankTotalClosing != null;
    // Trial Balance control check — surfaced next to Q3 (solvency) as an
    // independent cross-check that ApexFin's figures agree with Xero.
    const tbTotals = latestTB && latestTB.totals ? latestTB.totals : null;
    // Bank Reconciliation status — already shown on the Reconciliations
    // screen; repeated here so the Director's Report doesn't require a
    // separate visit to confirm the bank account itself reconciles.
    const brTotals = latestBR && latestBR.totals ? latestBR.totals : null;
    // General Ledger / Account Transactions activity — prefer General
    // Ledger (fuller export) but fall back to Account Transactions so
    // the card still populates if only one of the two was imported.
    const ledgerSource = latestGL || latestAT;
    const ledgerTotals = ledgerSource && ledgerSource.totals ? ledgerSource.totals : null;
    const ledgerLabel = latestGL ? 'General Ledger' : latestAT ? 'Account Transactions' : null;

    // ---- 2026-08-30 fix: combined reconciliation status — folds the
    // internal Budgets-module reconciliation flag together with the
    // REAL imported Bank Reconciliation unreconciled-item count, so the
    // preliminary/reconciled banner at the top of this report and the
    // "Reconciliation status" tile in the Executive Summary never say
    // "0 pending" while the Xero control check further down correctly
    // shows real unreconciled bank items. Either source alone can now
    // drive the "still pending" state, and the sublabel says which.
    const bankUnreconciledCount = brTotals ? brTotals.unreconciledCount : 0;
    const combinedPendingCount = unreconciledBudgets.length + bankUnreconciledCount;
    const combinedReconLabel = combinedPendingCount === 0
      ? (brTotals ? 'All reconciled (incl. bank)' : 'All reconciled')
      : [
          unreconciledBudgets.length ? `${unreconciledBudgets.length} budget line(s)` : null,
          bankUnreconciledCount ? `${bankUnreconciledCount} bank item(s)` : null,
        ].filter(Boolean).join(' + ') + ' pending';

    const FY_PERIOD_LABEL = window.Store.fyLabel(window.Store.today());
    const cf = window.computeCashFlow ? window.computeCashFlow(FY_PERIOD_LABEL, activeScenario, budgets, capexProjects) : null;
    // 13-week (~3 month) look-ahead cash view, built from the same
    // computeCashFlow series so it never drifts from the Cash Flow screen.
    const next13WeekOutflow = cf ? Math.abs(cf.investing.slice(1, 4).reduce((a, v) => a + Math.min(0, v), 0)) : 0;
    const next13WeekInflow = cf ? cf.operating.slice(1, 4).reduce((a, v) => a + Math.max(0, v), 0) : 0;
    const solvent = cf && cf.hasData ? cf.minCash > 0 : true;
    const withinRunwayThreshold = cf && cf.hasData ? cf.minCash >= 60 : true;

    // ---- Q1: Where's the money coming from — client feedback
    // (2026-08-30): Arsela is more of a cost centre than a trading
    // business, so "money coming from" is NOT always trading revenue —
    // it can be shareholder/parent capital injections, intercompany
    // funding, or loans drawn to cover the cost base. Trading revenue
    // alone (P&L) would forever show A$0 for a pure cost-centre entity
    // even while it is being actively funded. Now pulls from BOTH real
    // imported Xero reports (never budgets/CAPEX, which are spend-only
    // and have no income data model):
    //   - Revenue (P&L revenueBySource) — genuine trading income.
    //   - Financing inflows (Cash Flow Actuals, Financing activity
    //     lines with a positive YTD/current total) — capital
    //     injections, shareholder/parent funding, loans drawn. This
    //     report type has been part of the Data Imports hub since the
    //     8-report-type build but was previously read into `latestCFA`
    //     and never actually used anywhere in this report.
    // The two are always shown as SEPARATE labelled lines (never
    // merged into one figure) so a director can see whether the
    // business is earning its own way or being funded externally.
    const revenueBySource = latestPL && latestPL.totals ? (latestPL.totals.revenueBySource || []) : [];
    const totalRevenueYTD = latestPL && latestPL.totals ? (latestPL.totals.totalRevenueYTD || 0) : 0;
    const cfaTotals = latestCFA && latestCFA.totals ? latestCFA.totals : null;
    // Financing lines individually, positive (inflow) ones only — a
    // financing OUTFLOW (e.g. a dividend paid, loan repaid) is not a
    // "money coming from" source and is deliberately excluded here.
    const financingInflowLines = (latestCFA && Array.isArray(latestCFA.rows) ? latestCFA.rows : [])
      .filter((r) => r.activity === 'Financing' && ((r.ytd || r.current || 0) > 0))
      .map((r) => ({ description: r.description, amount: r.ytd || r.current || 0 }))
      .sort((a, b) => b.amount - a.amount);
    const totalFinancingInflowYTD = cfaTotals ? Math.max(0, cfaTotals.netFinancingYTD || 0) : 0;
    const hasFinancingData = cfaTotals != null;
    const hasMoneySourceData = latestPL != null || hasFinancingData;
    // Combined total across both real sources, for the headline figure.
    const totalMoneyInYTD = totalRevenueYTD + totalFinancingInflowYTD;
    // Cost-centre framing: revenue is negligible/zero but financing
    // inflows are the actual funding source — call this out explicitly
    // rather than implying the business earns nothing.
    const isCostCentreFunded = hasFinancingData && totalFinancingInflowYTD > 0 && totalRevenueYTD <= 0;

    // ---- Q2: Do we have enough to cover our expenses — a real coverage
    // ratio when a Balance Sheet and/or Aged Receivables/Payables have
    // been imported (cash+receivables due vs payables+ongoing burn),
    // else falls back to the existing budget-derived runway view so the
    // section is never blank on a Store that only has budgets/CAPEX.
    const arOutstanding = latestAR && latestAR.totals ? (latestAR.totals.totalOutstanding || 0) : null;
    const apOutstanding = latestAP && latestAP.totals ? (latestAP.totals.totalOutstanding || 0) : null;
    const hasCoverageData = arOutstanding != null || apOutstanding != null;
    // Monthly burn re-used from the existing cash-flow model (AUD, in
    // millions -> convert to whole units for comparison with AR/AP).
    const monthlyBurnUnits = cf ? (cf.monthlyBurn || 0) * 1e6 : 0;
    // "Cash on hand" prefers the REAL Xero bank balance (Bank Summary
    // import) over the budget-derived cash-flow-model forecast — a
    // Bank Summary import always reflects actual money in the bank as
    // at its report date, whereas the cash-flow model is a projection.
    // Falls back to the forecast only when no Bank Summary is imported.
    const cashOnHandUnits = hasBankSummary ? bankTotalClosing : (cf ? cf.closingCash * 1e6 : 0);
    const cashOnHandSource = hasBankSummary ? `Bank Summary as at ${latestBSum.period}` : 'cash flow model (forecast)';
    const coverageMonths = (hasCoverageData && monthlyBurnUnits > 0)
      ? ((arOutstanding || 0) - (apOutstanding || 0) + cashOnHandUnits) / monthlyBurnUnits
      : null;
    // ---- Director feedback 2026-09-24, Item 6 (High): "'Enough to
    // cover our expenses? Yes' appears to rely on the A$30.8K July bank
    // balance... Compare current cash plus confirmed funding against
    // dated upcoming payroll, super, tax and other payments. Show the
    // funding gap and the date cash runs short." canCoverExpenses is
    // now driven by a real dated 13-week cash projection
    // (buildFundingGapProjection, defined above the component) instead
    // of a single point-in-time balance check — "Yes" now specifically
    // means "cash does not go negative in the projection", and the UI/
    // PDF surface the projected low point AND its date, not just a
    // yes/no. Falls back to the old simpler AR/AP/bank check only when
    // there isn't enough data (no Bank Summary at all) to run a
    // projection, so the section is never blank.
    const [fgY, fgM] = (monthKey || '').split('-').map(Number);
    const fundingGapReportDate = (fgY && fgM) ? new Date(fgY, fgM - 1, 1) : window.Store.today();
    const fundingGapProjection = buildFundingGapProjection({ latestBSum, latestPL, latestAP, latestAR, reportMonthDate: fundingGapReportDate });
    const canCoverExpenses = fundingGapProjection
      ? fundingGapProjection.shortfallDate == null
      : (hasCoverageData
        ? ((arOutstanding || 0) + cashOnHandUnits) >= (apOutstanding || 0)
        : (hasBankSummary ? cashOnHandUnits > 0 : (cf && cf.hasData ? cf.minCash > 0 : null)));

    // ---- Q3: Are we solvent — real assets-vs-liabilities from the
    // latest imported Balance Sheet (the client's stated definition of
    // solvency), falling back to the cash-runway proxy (`solvent` above)
    // only when no Balance Sheet has been imported yet.
    const bsTotals = latestBS && latestBS.totals ? latestBS.totals : null;
    const realSolvent = bsTotals ? bsTotals.totalAssets >= bsTotals.totalLiabilities : null;
    const currentRatio = bsTotals ? bsTotals.currentRatio : null;
    const workingCapital = bsTotals ? bsTotals.workingCapital : null;

    // ---- 2026-08-30 fix (THE primary bug from the client's screenshot):
    // the Executive Summary's top-line KPIs (Xero Actuals / Open
    // Commitments / Actual+Commitments / Forecast Final Cost / Actual vs
    // Budget-to-Date) were 100% derived from the internal Budgets module
    // (`s.budgets`), which is empty on a fresh Store — a client who
    // imports real Xero reports but never creates a Budget entry saw
    // every one of these tiles as a flat "A$ 0", even though the exact
    // same screen's Q1/Q2/Q3 and Xero control checks sections (a few
    // hundred pixels lower) correctly showed real imported figures. That
    // contradiction is the direct cause of "why isn't my Xero import
    // reflected" — fixed with the SAME pattern already used for Q2's
    // cash-on-hand: prefer the Budget-tracking figures when budgets
    // exist (unchanged behaviour for clients who use the Budgets
    // module), and fall back to the equivalent REAL imported Xero figure
    // when no budgets exist, so this block is never silently
    // disconnected from what was actually imported. Each fallback is
    // explicitly labelled so the basis is never ambiguous.
    const hasBudgets = budgets.length > 0;
    // Xero P&L's Cost of Sales + Operating/Other Expense lines = the
    // real reconciled "money spent" figure per Xero, independent of the
    // Budgets module.
    const xeroExpenseYTD = latestPL && latestPL.totals
      ? (latestPL.totals.totalCostOfSalesYTD || 0) + (latestPL.totals.totalExpenseYTD || 0)
      : null;
    const xeroActualsBasis = hasBudgets ? totalSpent : xeroExpenseYTD;
    const xeroActualsSourceLabel = hasBudgets
      ? `${burnPct.toFixed(1)}% of total plan`
      : (latestPL ? `Total expenses YTD per Xero P&L (${latestPL.period})` : null);
    // Aged Payables outstanding = a real, imported "amount owed but not
    // yet paid" figure — the closest Xero-backed equivalent to "open
    // commitments" when no internal Budget commitments exist.
    const openCommitmentsBasis = hasBudgets ? totalCommitted : apOutstanding;
    const openCommitmentsSourceLabel = hasBudgets
      ? 'Approved, not yet posted'
      : (apOutstanding != null ? `Payables outstanding (Aged Payables, ${latestAP.period})` : null);
    const actualPlusCommitmentsBasis = (xeroActualsBasis != null || openCommitmentsBasis != null)
      ? (xeroActualsBasis || 0) + (openCommitmentsBasis || 0) : null;
    // ---- Director feedback 2026-09-24, Item 5 (High): "'Forecast final
    // cost A$203.5K' is projected from July expenses alone... Hide this
    // until the full year-to-date P&L and a usable budget or cost
    // forecast are loaded." Root cause: the old fallback (no budgets)
    // took whatever SINGLE P&L snapshot happened to be latest and
    // divided by % of year elapsed — if that snapshot was really just
    // one month's figures (as Xero's real monthly export columns are —
    // confirmed against the client's actual multi-month P&L exports,
    // each column is that MONTH's actuals, not a running total), the
    // projection silently extrapolated a whole year from one month.
    // Fix: the naive run-rate fallback is removed entirely. Forecast
    // Final Cost now only shows when BOTH conditions the client asked
    // for are met: (1) a usable Budget/cost-forecast plan exists
    // (hasBudgets — the same real forecastFinal figures the Budgets
    // module already tracks), AND (2) the underlying Xero P&L actually
    // covers every month of this FY-to-date (hasFullYTDPL below) rather
    // than a single carried-forward month standing in for the whole
    // year. Otherwise it is hidden with an explicit reason, never
    // silently substituted.
    const fyStartKeyForForecast = fyStartKeyForMonthKey(monthKey);
    const monthsElapsedInFY = (() => {
      if (!fyStartKeyForForecast || !monthKey) return 0;
      const [sy, sm] = fyStartKeyForForecast.split('-').map(Number);
      const [ey, em] = monthKey.split('-').map(Number);
      if (!sy || !ey) return 0;
      return (ey - sy) * 12 + (em - sm) + 1;
    })();
    const fyPLMonthsOnFile = fyMonthlySeries('profitAndLoss', monthKey).length;
    const hasFullYTDPL = monthsElapsedInFY > 0 && fyPLMonthsOnFile >= monthsElapsedInFY;
    const forecastFinalBasis = (hasBudgets && hasFullYTDPL) ? totalForecastFinal : null;
    const forecastFinalSourceLabel = forecastFinalBasis != null ? 'Full-year projection (full FY-to-date P&L on file)' : null;
    const forecastFinalHiddenReason = hasBudgets
      ? (!hasFullYTDPL ? `Hidden — only ${fyPLMonthsOnFile} of ${monthsElapsedInFY} FY-to-date month(s) of Profit & Loss are on file. Import every month from July to see a reliable forecast.` : null)
      : 'Hidden — add a Budget/cost-forecast plan and import every FY-to-date month of Profit & Loss to see a reliable forecast.';
    // "Actual vs budget-to-date" is a comparison AGAINST A PLAN — with no
    // Budgets module entries there genuinely is no plan to compare
    // against, so this stays an honest empty state rather than a
    // fabricated or misleading substitute.
    const budgetToDateBasis = hasBudgets ? budgetToDate : null;
    const varianceToDateBasis = hasBudgets ? varianceToDate : null;

    // Department rollup — carries ALL bases (actual/committed/forecast)
    // so a near-zero-spend department against a large allocation is never
    // shown as a flat "green" underspend without the fuller picture.
    const deptRollup = {};
    budgets.forEach((b) => {
      if (!deptRollup[b.dept]) deptRollup[b.dept] = { allocated: 0, spent: 0, committed: 0, forecastFinal: 0 };
      deptRollup[b.dept].allocated += b.allocated;
      deptRollup[b.dept].spent += (b.reconciled ? (b.spent || 0) : 0);
      deptRollup[b.dept].committed += (b.committed || 0);
      deptRollup[b.dept].forecastFinal += (b.forecastFinal || b.spent || 0);
    });
    const deptRows = Object.entries(deptRollup)
      .map(([dept, v]) => {
        const budgetToDateDept = v.allocated * fyPct;
        const actualVsBudgetToDate = v.spent - budgetToDateDept;
        const actualPlusCommitted = v.spent + v.committed;
        const forecastVariance = v.forecastFinal - v.allocated;
        // A department showing near-zero spend against a large allocation
        // this early in the year is a TIMING gap, not a genuine saving —
        // flag it explicitly instead of coloring it green.
        const isTimingGap = v.spent < v.allocated * 0.05 && fyPct > 0.05;
        return {
          dept, ...v, budgetToDateDept, actualVsBudgetToDate, actualPlusCommitted, forecastVariance, isTimingGap,
          action: forecastVariance > v.allocated * 0.03 ? 'Reforecast / seek top-up' : isTimingGap ? 'Confirm spend timing with dept owner' : forecastVariance < -v.allocated * 0.1 ? 'Review for reallocation' : 'Monitor',
        };
      })
      .sort((a, b) => Math.abs(b.forecastVariance) - Math.abs(a.forecastVariance));

    const REPORT_DATE = window.Store.today();
    // "Report month" (what this report is ABOUT) vs. "prepared" date
    // (when it was generated — always today, since the app always
    // compiles the report on demand). Viewing a past month via the
    // picker changes monthLabel/isCurrentMonth but never dateLabel —
    // a director should always see when a snapshot was actually pulled.
    const [reportMonthY, reportMonthM] = (monthKey || '').split('-').map(Number);
    const reportMonthDate = (reportMonthY && reportMonthM) ? new Date(reportMonthY, reportMonthM - 1, 1) : REPORT_DATE;
    const monthLabel = reportMonthDate.toLocaleDateString('en-AU', { month: 'long', year: 'numeric' });
    const dateLabel = REPORT_DATE.toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' });
    const isCurrentMonth = !monthKey || monthKey === `${REPORT_DATE.getFullYear()}-${String(REPORT_DATE.getMonth() + 1).padStart(2, '0')}`;
    // An incomplete month/period must be labeled a preliminary snapshot,
    // not presented as a complete closed-period report. Now also folds
    // in real imported bank-reconciliation items (see combinedPendingCount
    // above) so this can't say "Reconciled" while a real Xero import
    // shows unreconciled bank lines. A past month being VIEWED is never
    // "preliminary" in the fyPct-incomplete sense (that only applies to
    // the current, still-in-progress month) — only its own reconciliation
    // state matters.
    const isPreliminary = combinedPendingCount > 0 || (isCurrentMonth && fyPct < 1);

    const exportCSV = () => {
      exportRowsToCSV(
        `directors-report-${monthLabel.replace(/\s+/g, '-').toLowerCase()}`,
        ['Section', 'Metric', 'Value'],
        [
          ['Basis', `Reporting status`, isPreliminary ? `Preliminary snapshot as at ${dateLabel}` : `Reconciled — ${FY_PERIOD_LABEL}`],
          ['Basis', 'Reconciled Xero actuals through', latestActualsThrough || 'n/a'],
          ['Basis', 'Budgets pending reconciliation (count)', unreconciledBudgets.length],
          ['Basis', 'Bank items unreconciled (from latest Bank Reconciliation import)', brTotals ? bankUnreconciledCount : 'Not imported'],
          ['Basis', 'Approved expenses not yet posted in Xero (count)', unpostedExpenses.length],
          // 2026-08-30: uses the same hasBudgets-aware basis variables as
          // the on-screen Executive Summary (xeroActualsBasis etc.) so a
          // no-budgets client's export matches what the screen shows,
          // instead of falling back to the raw budgets-only totals (which
          // are always 0 when s.budgets is empty).
          ['Summary', 'Total allocated (AUD)', hasBudgets ? totalAllocated : 'n/a — no Budgets module entries'],
          // NOTE: these Summary rows are RAW numbers (not run through
          // fmtMYR/fmtAUD) so the CSV always carries the true underlying
          // value regardless of basis — no currency-conversion risk here.
          ['Summary', 'Xero actuals — reconciled only (AUD)', xeroActualsBasis != null ? Math.round(xeroActualsBasis) : 'Not answerable — no budgets or Profit & Loss imported'],
          ['Summary', 'Xero actuals basis', xeroActualsSourceLabel || 'n/a'],
          ['Summary', 'Open commitments (AUD)', openCommitmentsBasis != null ? Math.round(openCommitmentsBasis) : 'Not answerable — no budgets or Aged Payables imported'],
          ['Summary', 'Open commitments basis', openCommitmentsSourceLabel || 'n/a'],
          ['Summary', 'Actual + commitments (AUD)', actualPlusCommitmentsBasis != null ? Math.round(actualPlusCommitmentsBasis) : 'Not answerable'],
          ['Summary', 'Forecast final cost (AUD)', forecastFinalBasis != null ? Math.round(forecastFinalBasis) : forecastFinalHiddenReason],
          ['Summary', 'Forecast final cost basis', forecastFinalSourceLabel || 'n/a'],
          ['Summary', 'Burn vs total budget (%)', hasBudgets ? burnPct.toFixed(1) : 'n/a — no Budgets module entries'],
          ['Summary', `Budget to date (${Math.round(fyPct * 100)}% of ${FY_PERIOD_LABEL} elapsed) (AUD)`, budgetToDateBasis != null ? Math.round(budgetToDateBasis) : 'No plan to compare'],
          ['Summary', 'Actual vs budget-to-date variance (AUD)', varianceToDateBasis != null ? Math.round(varianceToDateBasis) : 'No plan to compare — add budgets to see a plan-vs-actual variance'],
          ['Approvals', 'Pending approvals (count)', pendingApprovals.length],
          ['Approvals', 'Pending approvals (AUD)', pendingApprovalValue],
          ['Approvals', 'Urgent approvals (count)', urgentApprovals.length],
          ['CAPEX', 'Approved (AUD)', capexApproved],
          ['CAPEX', 'Committed / total exposure (AUD)', capexCommitted],
          ['CAPEX', 'Paid actuals (AUD)', capexSpent],
          ...(cf ? [
            ['Cash Flow', `Active scenario`, activeScenario.n || 'Base case'],
            [`Cash Flow`, `Closing cash ${FY_PERIOD_LABEL} (AUD M)`, cf.closingCash],
            ['Cash Flow', 'Runway (months)', cf.runwayMonths || 'n/a'],
            ['Cash Flow', 'Monthly burn (AUD M)', cf.monthlyBurn],
            ['Cash Flow', 'Minimum projected cash balance (AUD M)', cf.minCash],
            ['Cash Flow', 'Next 13-week forecast inflow (AUD M)', next13WeekInflow.toFixed(1)],
            ['Cash Flow', 'Next 13-week forecast outflow (AUD M)', next13WeekOutflow.toFixed(1)],
            ['Cash Flow', 'Solvency status', solvent ? (withinRunwayThreshold ? 'Solvent — within threshold' : 'Solvent — below comfort threshold') : 'At risk — projected negative balance'],
          ] : []),
          // Three questions (client ask, 2026-08-19) — Xero-import-backed where available.
          // Q1 combines trading revenue (P&L) and financing inflows
          // (Cash Flow Actuals — shareholder/parent funding, loans) as
          // two separate lines (client ask, 2026-08-30 — Arsela is a
          // cost centre, so revenue alone would misrepresent funding).
          ['Q1: Where is the money coming from', 'Total revenue + financing inflows YTD (AUD)', hasMoneySourceData ? totalMoneyInYTD : 'Not answerable — no Profit & Loss or Cash Flow Actuals imported'],
          ['Q1: Where is the money coming from', 'Trading revenue YTD (AUD)', latestPL ? totalRevenueYTD : 'Not imported'],
          ...(latestPL ? [['Q1: Where is the money coming from', 'Revenue period', latestPL.period]] : []),
          ...revenueBySource.slice(0, 5).map((r) => ['Q1: Revenue by source', r.account, r.ytd]),
          ['Q1: Where is the money coming from', 'Financing inflows YTD (AUD)', hasFinancingData ? totalFinancingInflowYTD : 'Not imported'],
          ...(hasFinancingData ? [['Q1: Where is the money coming from', 'Financing period', latestCFA.period]] : []),
          ...financingInflowLines.slice(0, 5).map((r) => ['Q1: Financing inflow by line', r.description, r.amount]),
          ['Q1: Where is the money coming from', 'Cost-centre funded (no/negligible trading revenue)', isCostCentreFunded ? 'Yes' : 'No'],
          ['Q2: Enough to cover expenses', 'Status', canCoverExpenses == null ? 'Not answerable' : (canCoverExpenses ? 'Yes — covered' : 'At risk — shortfall')],
          ...(hasCoverageData ? [
            ['Q2: Enough to cover expenses', 'Receivables outstanding (AUD)', arOutstanding],
            ['Q2: Enough to cover expenses', 'Payables outstanding (AUD)', apOutstanding],
            ['Q2: Enough to cover expenses', 'Cash on hand (AUD)', cashOnHandUnits],
            ['Q2: Enough to cover expenses', 'Cash on hand source', cashOnHandSource],
            ['Q2: Enough to cover expenses', 'Months of burn covered', coverageMonths != null ? coverageMonths.toFixed(1) : 'n/a'],
          ] : []),
          // 2026-11-28 fix (client report: "dangerous unconditional
          // 'Insolvent' claim from a partial balance-sheet import") —
          // only assert Solvent/Insolvent when the imported Balance
          // Sheet actually balances (Assets = Liabilities + Equity);
          // otherwise flag the import as unreliable instead of stating
          // a solvency conclusion from incomplete/malformed data.
          ['Q3: Are we solvent', 'Status', bsTotals ? (bsTotals.isBalanced ? (realSolvent ? 'Solvent' : 'Insolvent — liabilities exceed assets') : 'Balance Sheet import incomplete — Assets ≠ Liabilities + Equity, re-check the export') : `Proxy only (cash runway) — ${solvent ? 'within/below threshold, no Balance Sheet imported' : 'at risk'}`],
          ...(bsTotals ? [
            ['Q3: Are we solvent', 'Total assets (AUD)', bsTotals.totalAssets],
            ['Q3: Are we solvent', 'Total liabilities (AUD)', bsTotals.totalLiabilities],
            ['Q3: Are we solvent', 'Working capital (AUD)', workingCapital],
            ['Q3: Are we solvent', 'Current ratio', currentRatio != null ? currentRatio.toFixed(2) : 'n/a'],
            // 2026-11-28 fix: latestBS.period is already "As at DD Mon
            // YYYY" (ASAT_TYPES default in DataImportsScreen.js) — this
            // row's own label already says "as at" via asAtLabel-style
            // phrasing, so render the period as-is instead of prefixing
            // another "as at" (which produced "as at As at ...").
            ['Q3: Are we solvent', 'Balance Sheet period', latestBS.period],
          ] : []),
          // Xero control checks (client ask, 2026-08-26) — Trial Balance,
          // Bank Reconciliation, Bank Summary and ledger activity, the
          // five report types that previously had no downstream consumer.
          ['Xero control checks', 'Trial Balance status', tbTotals ? (tbTotals.balanced ? 'Balanced' : 'Out of balance') : 'Not imported'],
          ...(tbTotals ? [['Xero control checks', 'Trial Balance debit/credit (AUD)', `${tbTotals.totalDebit} / ${tbTotals.totalCredit}`]] : []),
          ['Xero control checks', 'Bank Reconciliation status', brTotals ? `${brTotals.unreconciledCount} unreconciled item(s), difference ${brTotals.difference}` : 'Not imported'],
          ['Xero control checks', 'Bank Summary total closing balance (AUD)', hasBankSummary ? bankTotalClosing : 'Not imported'],
          ['Xero control checks', `${ledgerLabel || 'Ledger activity'}`, ledgerTotals ? `${ledgerTotals.rowCount} lines across ${ledgerTotals.accountCount} account(s)` : 'Not imported'],
          ['Xero sync', 'Report types imported', `${xeroImportedCount} of ${xeroTypeList.length}`],
          ...(xeroMissing.length ? [['Xero sync', 'Not yet imported', xeroMissing.map((t) => t.label).join('; ')]] : []),
          ...deptRows.map((d) => [`Department — ${d.dept}`, 'Allocated / Actual (reconciled) / Committed / Forecast final (AUD)', `${d.allocated} / ${d.spent} / ${d.committed} / ${d.forecastFinal}`]),
        ]
      );
    };

    const exportPDF = () => {
      if (!window.jspdf) { window.Store.toast('PDF library still loading — try again in a moment', 'warning'); return; }
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF({ unit: 'pt', format: 'a4' });
      const pageW = doc.internal.pageSize.getWidth();
      let y = 50;

      doc.setFontSize(18); doc.setFont(undefined, 'bold');
      doc.text('ApexFin — Monthly Director\'s Report', 40, y);
      y += 20;
      doc.setFontSize(11); doc.setFont(undefined, 'normal'); doc.setTextColor(90);
      doc.text(`${monthLabel} · Prepared ${dateLabel} · Arsela Resources`, 40, y);
      doc.setTextColor(0);
      y += 28;

      doc.setFontSize(13); doc.setFont(undefined, 'bold');
      doc.text('1. Executive summary', 40, y); y += 8;
      doc.autoTable({
        startY: y, margin: { left: 40, right: 40 }, theme: 'grid',
        head: [['Metric', 'Value']],
        body: [
          // 2026-08-30: same hasBudgets-aware basis variables as the
          // on-screen Executive Summary, so the PDF export matches what
          // the screen shows for a no-budgets client instead of always
          // printing A$0.
          [`Total ${FY_PERIOD_LABEL} budget allocated`, hasBudgets ? fmtMYR(totalAllocated, { compact: true }) : 'n/a — no Budgets module entries'],
          // 2026-08-30: real Xero figures are AUD and must use fmtAUD (no
          // conversion) — fmtMYR would silently shrink them by the
          // MYR->AUD display rate. Budget-basis figures stay on fmtMYR.
          ['Xero actuals — reconciled only', xeroActualsBasis != null ? `${hasBudgets ? fmtMYR(xeroActualsBasis, { compact: true }) : fmtAUD(xeroActualsBasis, { compact: true })} (${xeroActualsSourceLabel})` : 'Not answerable — no budgets or Profit & Loss imported'],
          ['Open commitments', openCommitmentsBasis != null ? `${hasBudgets ? fmtMYR(openCommitmentsBasis, { compact: true }) : fmtAUD(openCommitmentsBasis, { compact: true })} (${openCommitmentsSourceLabel})` : 'Not answerable — no budgets or Aged Payables imported'],
          ['Actual + commitments', actualPlusCommitmentsBasis != null ? (hasBudgets ? fmtMYR(actualPlusCommitmentsBasis, { compact: true }) : fmtAUD(actualPlusCommitmentsBasis, { compact: true })) : 'Not answerable'],
          ['Forecast final cost (full year)', forecastFinalBasis != null ? `${hasBudgets ? fmtMYR(forecastFinalBasis, { compact: true }) : fmtAUD(forecastFinalBasis, { compact: true })} (${forecastFinalSourceLabel})` : forecastFinalHiddenReason],
          ['Burn vs total annual budget', hasBudgets ? `${burnPct.toFixed(1)}%` : 'n/a — no Budgets module entries'],
          [`Budget to date (${Math.round(fyPct * 100)}% of ${FY_PERIOD_LABEL} elapsed)`, budgetToDateBasis != null ? fmtMYR(budgetToDateBasis, { compact: true }) : 'No plan to compare'],
          ['Actual vs budget-to-date variance', varianceToDateBasis != null ? `${varianceToDateBasis >= 0 ? '+' : '−'}${hasBudgets ? fmtMYR(Math.abs(varianceToDateBasis), { compact: true }) : fmtAUD(Math.abs(varianceToDateBasis), { compact: true })} ${varianceToDateBasis >= 0 ? 'over' : 'under'}` : 'No plan to compare — add budgets to see a plan-vs-actual variance'],
          ['Budgets currently over plan', hasBudgets ? `${overBudget.length} of ${budgets.length}` : 'n/a — no Budgets module entries'],
          ['Budgets pending reconciliation to Xero', hasBudgets ? `${unreconciledBudgets.length} of ${budgets.length}` : 'n/a — no Budgets module entries'],
          ['Bank items unreconciled (Bank Reconciliation import)', brTotals ? String(bankUnreconciledCount) : 'Not imported'],
          ['Approved expenses not yet posted in Xero', `${unpostedExpenses.length}`],
          ['Pending approvals', `${pendingApprovals.length} (${fmtMYR(pendingApprovalValue, { compact: true })}), ${urgentApprovals.length} urgent`],
          ['Reporting status', isPreliminary ? `Preliminary snapshot as at ${dateLabel}` : 'Reconciled'],
        ],
        styles: { fontSize: 9.5 }, headStyles: { fillColor: [19, 67, 203] },
      });
      y = doc.lastAutoTable.finalY + 24;

      doc.setFontSize(13); doc.setFont(undefined, 'bold');
      doc.text('2. Department budget performance', 40, y); y += 8;
      doc.autoTable({
        startY: y, margin: { left: 40, right: 40 }, theme: 'grid',
        head: [['Department', 'Allocated', 'Actual (reconciled)', 'Committed', 'Forecast variance', 'Action']],
        body: deptRows.map((d) => [
          d.dept, fmtMYR(d.allocated, { compact: true }), fmtMYR(d.spent, { compact: true }), fmtMYR(d.committed, { compact: true }),
          `${d.forecastVariance >= 0 ? '+' : '−'}${fmtMYR(Math.abs(d.forecastVariance), { compact: true })}`,
          d.action,
        ]),
        styles: { fontSize: 8.5 }, headStyles: { fillColor: [19, 67, 203] },
      });
      y = doc.lastAutoTable.finalY + 24;

      if (y > 620) { doc.addPage(); y = 50; }
      doc.setFontSize(13); doc.setFont(undefined, 'bold');
      doc.text('3. CAPEX programme', 40, y); y += 8;
      doc.autoTable({
        startY: y, margin: { left: 40, right: 40 }, theme: 'grid',
        head: [['Project', 'Approved', 'Committed (total exposure)', 'Paid actuals', 'Stage']],
        body: capexProjects.map((c) => [c.name, fmtMYR(c.approved, { compact: true }), fmtMYR(c.committed, { compact: true }), fmtMYR(c.paidActuals != null ? c.paidActuals : c.spent, { compact: true }), c.stage]),
        styles: { fontSize: 8.5 }, headStyles: { fillColor: [19, 67, 203] },
      });
      y = doc.lastAutoTable.finalY + 24;

      if (y > 620) { doc.addPage(); y = 50; }
      doc.setFontSize(13); doc.setFont(undefined, 'bold');
      doc.text('4. Cash flow position', 40, y); y += 8;
      doc.setFontSize(9.5); doc.setFont(undefined, 'normal');
      if (cf) {
        doc.text(`Active scenario: ${activeScenario.n || 'Base case'} — ${activeScenario.note || `Current approved ${FY_PERIOD_LABEL} plan.`}`, 40, y); y += 14;
        doc.text(`Closing cash (${FY_PERIOD_LABEL}): ${curLabel(cf.closingCash)} · Runway: ${cf.runwayMonths ? cf.runwayMonths + ' months' : 'n/a'} · Monthly burn: ${curLabel(cf.monthlyBurn)}`, 40, y); y += 14;
        doc.text(`Minimum projected cash balance: ${curLabel(cf.minCash)} · Next 13-week inflow: ${curLabel(next13WeekInflow)} · outflow: ${curLabel(next13WeekOutflow)}`, 40, y); y += 14;
        doc.text(`Solvency status: ${solvent ? (withinRunwayThreshold ? 'Solvent — within comfort threshold' : 'Solvent — below comfort threshold, monitor closely') : 'At risk — projected balance may go negative'}`, 40, y); y += 20;
      }

      if (y > 600) { doc.addPage(); y = 50; }
      doc.setFontSize(13); doc.setFont(undefined, 'bold');
      doc.text('5. The three questions this report must answer', 40, y); y += 8;
      doc.setFontSize(9.5); doc.setFont(undefined, 'normal');
      doc.text(`Q1 — Where's the money coming from: ${hasMoneySourceData ? `${fmtAUD(totalMoneyInYTD, { compact: true })} total ${isCostCentreFunded ? '(funded by financing, not trading revenue)' : 'revenue + financing inflows YTD'}. Trading revenue: ${latestPL ? fmtAUD(totalRevenueYTD, { compact: true }) + ` (${latestPL.period})` : 'not imported'}. Financing inflows: ${hasFinancingData ? fmtAUD(totalFinancingInflowYTD, { compact: true }) + ` (${latestCFA.period})` : 'not imported'}.` : 'Not answerable — no Profit & Loss or Cash Flow Actuals imported yet.'}`, 40, y, { maxWidth: pageW - 80 }); y += 14;
      if (latestPL && revenueBySource.length) {
        revenueBySource.slice(0, 3).forEach((r) => { doc.text(`   • ${r.account}: ${fmtAUD(r.ytd, { compact: true })}`, 40, y); y += 12; });
      }
      if (hasFinancingData && financingInflowLines.length) {
        financingInflowLines.slice(0, 3).forEach((r) => { doc.text(`   • ${r.description}: ${fmtAUD(r.amount, { compact: true })}`, 40, y); y += 12; });
      }
      y += 6;
      doc.text(`Q2 — Enough to cover our expenses: ${canCoverExpenses == null ? 'Not answerable — import Bank Summary and Profit & Loss.' : (canCoverExpenses ? 'Yes — covered over the next 13 weeks.' : 'At risk — funding gap projected.')}${fundingGapProjection ? ` Cash today ${fmtAUD(fundingGapProjection.openingCash, { compact: true })} (${asAtLabel(latestBSum)}), projected low point ${fmtAUD(fundingGapProjection.lowPoint, { compact: true })} around ${fundingGapProjection.lowPointDate}${fundingGapProjection.shortfallDate ? `, cash runs short around ${fundingGapProjection.shortfallDate}` : ''}.` : ''}`, 40, y, { maxWidth: pageW - 80 }); y += 26;
      // 2026-11-28 fix: latestBS.period is already "As at DD Mon YYYY"
      // (ASAT_TYPES default in DataImportsScreen.js) — say "Balance Sheet
      // {period}" rather than prefixing another "as at" (which produced
      // "as at As at ...").
      doc.text(`Q3 — Are we solvent: ${bsTotals ? (realSolvent ? `Yes — solvent. Assets ${fmtAUD(bsTotals.totalAssets, { compact: true })} vs liabilities ${fmtAUD(bsTotals.totalLiabilities, { compact: true })}, current ratio ${currentRatio != null ? currentRatio.toFixed(2) + 'x' : 'n/a'} (Balance Sheet ${latestBS.period}).` : `No — liabilities exceed assets. Assets ${fmtAUD(bsTotals.totalAssets, { compact: true })} vs liabilities ${fmtAUD(bsTotals.totalLiabilities, { compact: true })} (Balance Sheet ${latestBS.period}).`) : `No Balance Sheet imported — cash-runway proxy only (${solvent ? (withinRunwayThreshold ? 'within comfort threshold' : 'below comfort threshold') : 'at risk'}).`}`, 40, y, { maxWidth: pageW - 80 }); y += 30;

      if (y > 620) { doc.addPage(); y = 50; }
      doc.setFontSize(13); doc.setFont(undefined, 'bold');
      doc.text('6. Xero control checks', 40, y); y += 8;
      doc.autoTable({
        startY: y, margin: { left: 40, right: 40 }, theme: 'grid',
        head: [['Report', 'Status', 'Detail', 'Period']],
        body: [
          ['Trial Balance', tbTotals ? (tbTotals.balanced ? 'Balanced' : 'Out of balance') : 'Not imported', tbTotals ? `Debit ${fmtAUD(tbTotals.totalDebit, { compact: true })} / Credit ${fmtAUD(tbTotals.totalCredit, { compact: true })}` : '—', latestTB ? latestTB.period : '—'],
          ['Bank Reconciliation', brTotals ? (brTotals.unreconciledCount === 0 ? 'Fully reconciled' : `${brTotals.unreconciledCount} unreconciled`) : 'Not imported', brTotals ? `Difference ${fmtAUD(brTotals.difference, { compact: true })}` : '—', latestBR ? latestBR.period : '—'],
          ['Bank Summary', hasBankSummary ? 'Imported' : 'Not imported', hasBankSummary ? `Closing balance ${fmtAUD(bankTotalClosing, { compact: true })}` : '—', latestBSum ? latestBSum.period : '—'],
          [ledgerLabel || 'General Ledger / Account Transactions', ledgerTotals ? 'Imported' : 'Not imported', ledgerTotals ? `${ledgerTotals.rowCount} lines, ${ledgerTotals.accountCount} account(s)` : '—', ledgerSource ? ledgerSource.period : '—'],
        ],
        styles: { fontSize: 8.5 }, headStyles: { fillColor: [19, 67, 203] },
      });
      y = doc.lastAutoTable.finalY + 24;

      if (y > 640) { doc.addPage(); y = 50; }
      doc.setFontSize(13); doc.setFont(undefined, 'bold');
      doc.text('7. Approvals requiring director attention', 40, y); y += 8;
      doc.autoTable({
        startY: y, margin: { left: 40, right: 40 }, theme: 'grid',
        head: [['Item', 'Type', 'Amount', 'Requester', 'Urgent']],
        body: pendingApprovals.slice(0, 10).map((a) => [a.title, a.type, fmtMYR(a.amount, { compact: true }), a.requester, a.urgent ? 'Yes' : '']),
        styles: { fontSize: 8.5 }, headStyles: { fillColor: [19, 67, 203] },
      });

      if (y > 640) { doc.addPage(); y = 50; }
      doc.setFontSize(13); doc.setFont(undefined, 'bold');
      doc.text('8. Data limitations', 40, y); y += 8;
      doc.setFontSize(9.5); doc.setFont(undefined, 'normal');
      doc.text(`This report is ${isPreliminary ? 'a PRELIMINARY SNAPSHOT — ' : ''}based on Xero actuals reconciled through ${latestActualsThrough || 'n/a'}. ${unreconciledBudgets.length} of ${budgets.length} budget lines are pending reconciliation${brTotals ? `, and ${bankUnreconciledCount} bank item(s) are unreconciled per the latest Bank Reconciliation import (${latestBR.period})` : ''}, and ${unpostedExpenses.length} approved expense(s) are not yet posted in Xero. Figures beyond the reconciled-through date are forecasts, not actuals. Xero report types imported: ${xeroImportedCount} of ${xeroTypeList.length}.${xeroMissing.length ? ` Not yet imported: ${xeroMissing.map((t) => t.label).join(', ')}.` : ''}`, 40, y, { maxWidth: pageW - 80 });

      doc.save(`ApexFin-Directors-Report-${monthLabel.replace(/\s+/g, '-')}.pdf`);
      window.Store.toast('Director\'s report exported as PDF', 'success');
    };

    /* ---- Task #16 (client spec, 2026-09-24, verbatim structure — a
       genuine corporate "management account" pack, cost-centre aware):
         1. Short director summary — closing bank balance, monthly loss,
            major cash received, payments needing attention; vs last month.
         2. Profit and Loss — this month's result AND FY-to-date, vs the
            same month/YTD last year; explain major expense movements.
         3. Cash movement — opening + received − paid = closing, with
            shareholder/financing funding split out from trading revenue
            (Arsela is a cost centre, not a trading business); vs previous
            month and vs July (FY start).
         4. Balance Sheet — cash, amounts owed TO Arsela, unpaid
            obligations, shareholder loans and equity; this month-end vs
            the prior FY-year-end (30 June), exactly as Xero shows it.
         5. Next 1–3 months — expected receipts, payroll/tax/super/other
            committed payments, and any funding gap; forecast vs available
            cash.
         6. Items for directors — decisions needed, overdue payments,
            missing records and reconciliation issues; status since last
            report.
       Replaces the earlier 5-page "P&L/Equity/Balance Sheet only" pack
       (Task #15) — that structure never surfaced cash, financing funding
       or open items, all three of which the client explicitly asked to
       see. The report-ending date is ALWAYS the month selected via the
       Task #11 month picker (monthLabel/monthKey) — never hardcoded. ---- */
    // ---- Director feedback (2026-09-24, client ask): "make sure I CAN
    // VIEW MANAGEMENT ACCOUNT BEFORE DOWNLOAD" — exportManagementAccountsPDF
    // used to call doc.save() directly, which forces an immediate file
    // download with no way to check the report first. mode='preview'
    // (the button's new default) builds the exact same 7-page PDF but
    // renders it in an in-app modal (via doc.output('bloburl') in an
    // <iframe>) with an explicit "Download PDF" action in the footer;
    // mode='download' (used by that footer button) keeps the original
    // one-step doc.save() behaviour. Nothing about the PDF CONTENT
    // changes between the two modes — same jsPDF doc either way.
    const exportManagementAccountsPDF = (mode = 'preview') => {
      if (!window.jspdf) { window.Store.toast('PDF library still loading — try again in a moment', 'warning'); return; }
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF({ unit: 'pt', format: 'a4' });
      const pageW = doc.internal.pageSize.getWidth();
      const pageH = doc.internal.pageSize.getHeight();
      const COMPANY_NAME = 'Arsela Resources';
      const TOTAL_PAGES = 7; // cover + 6 sections
      const MARGIN = 40;
      // ---- Reference-template colours (2026-11-27 rebuild — client ask:
      // "FOLLOW EXACTLY THE FORMAT AND EVERYTHING", matched pixel-for-
      // pixel against the uploaded Arsela_Resources_Management_Accounts_
      // 30_November_2026-2.pdf via pdfplumber font/colour extraction).
      const NAVY = [11, 42, 74];       // table header fill, cover titles
      const CHARCOAL = [43, 47, 51];   // table/body text, subtitles
      const BLACK = [0, 0, 0];         // section headings, commentary
      const WHITE = [255, 255, 255];
      const BAND = [242, 245, 248];    // striped-table alternate row fill
      // Exact Arsela Resources logo, extracted at 300dpi from the
      // reference PDF itself (pdfplumber image crop) so every page
      // carries the identical mark the client's template uses.
      const LOGO_B64 = 'data:image/png;base64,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';
      const LOGO_W = 90, LOGO_H = 32.73; // matches reference aspect ratio (385x140)
      const addLogo = () => { try { doc.addImage(LOGO_B64, 'PNG', MARGIN - 4, 14, LOGO_W, LOGO_H); } catch (e) { /* ignore if image fails to decode */ } };
      // Client spec: the report-ending date is always the LAST calendar
      // day of the selected month (reportMonthDate itself is the 1st,
      // used elsewhere for label/FY-year math), not the 1st.
      const periodEndDate = new Date(reportMonthDate.getFullYear(), reportMonthDate.getMonth() + 1, 0);
      const periodEndLabel = periodEndDate.toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' });
      const priorYearPL = window.Store.xeroImportForYearAgo('profitAndLoss', monthKey);
      const priorYearBS = window.Store.xeroImportForYearAgo('balanceSheet', monthKey);
      const fyLabelStr = window.Store.fyLabel(reportMonthDate);

      // Prior calendar month's key/label (every section's "vs last month").
      const [rmY, rmM] = (monthKey || '').split('-').map(Number);
      const priorMonthDate = (rmY && rmM) ? new Date(rmY, rmM - 2, 1) : null;
      const priorMonthKey = priorMonthDate ? `${priorMonthDate.getFullYear()}-${String(priorMonthDate.getMonth() + 1).padStart(2, '0')}` : null;
      const priorMonthPL = priorMonthKey ? window.Store.xeroImportForMonth('profitAndLoss', priorMonthKey) : null;
      const priorMonthBSum = priorMonthKey ? window.Store.xeroImportForMonth('bankSummary', priorMonthKey) : null;
      const priorMonthCFA = priorMonthKey ? window.Store.xeroImportForMonth('cashFlowActuals', priorMonthKey) : null;
      const priorMonthShort = priorMonthDate ? priorMonthDate.toLocaleDateString('en-AU', { month: 'short', year: 'numeric' }) : 'prior month';
      const priorMonthLong = priorMonthDate ? priorMonthDate.toLocaleDateString('en-AU', { month: 'long', year: 'numeric' }) : 'the prior month';
      const monthShort = reportMonthDate.toLocaleDateString('en-AU', { month: 'short', year: 'numeric' });
      // July (FY start) snapshot — used for "opening cash this FY" lines.
      const fyStartKey = fyStartKeyForMonthKey(monthKey);
      const julyBSum = fyStartKey ? window.Store.xeroImportForMonth('bankSummary', fyStartKey) : null;
      const juneKey = `${(fyStartKey || monthKey || '').split('-')[0]}-06`;
      const juneBS = window.Store.xeroImportForMonth('balanceSheet', juneKey);
      const juneYear = juneKey.split('-')[0];
      const juneShort = `30 Jun ${juneYear}`;
      const periodEndShort = periodEndDate.toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });
      // Prior-FY equity movement snapshot (same 1 Jul–report-month window,
      // one year earlier) — the only source of a genuine prior-year net
      // loss figure per the client's real Xero exports (the standalone
      // P&L export has no prior-year expense breakdown at all).
      const priorYearEquity = window.Store.xeroImportForYearAgo('equityMovement', monthKey);
      const curEquity = window.Store.xeroImportForMonth ? window.Store.xeroImportForMonth('equityMovement', monthKey) : null;

      // ---- Bank reconciliation detail — the reference's Section 1/3/6
      // rely on the ACTUAL unreconciled statement lines and the Westpac
      // statement's own opening/closing figures, not just the aggregate
      // totals already read into brTotals above.
      const brRows = latestBR && Array.isArray(latestBR.rows) ? latestBR.rows : [];
      const brMeta = latestBR && latestBR.meta ? latestBR.meta : {};
      const unreconciledRows = brRows.filter((r) => r.status !== 'Reconciled');
      const statementBalance = brTotals ? brTotals.statementBalance : null;
      const xeroLedgerBalance = brTotals ? brTotals.xeroBalance : (closingBank => closingBank)(hasBankSummary ? bankTotalClosing : null);
      const statementDate = brMeta.statementDate || (latestBR ? latestBR.period : null);
      const reconciliationDate = brMeta.reconciliationDate || statementDate;

      const amt = (v) => (v == null ? '—' : fmtAUD(v, { decimals: 2 }));
      const changeVs = (cur, prev) => (cur == null || prev == null) ? null : cur - prev;
      const friendlyTxnLabel = (desc) => {
        const d = (desc || '').toLowerCase();
        if (/super|payclear|superchoice/.test(d)) return 'Superannuation payment';
        if (/payg|withhold/.test(d)) return 'PAYG payment';
        if (/wages|salary|salaries|payroll/.test(d)) return 'Payroll payment';
        if (/withdrawal/.test(d)) return 'Withdrawal';
        return (desc || 'Statement line').slice(0, 40);
      };

      /* ---- Inline bold/normal mixed-run paragraph renderer — the
         reference bolds specific dollar figures inside otherwise plain
         commentary sentences (e.g. "...wages and salaries of A$35,104.67
         and superannuation of A$4,212.56."). jsPDF has no native rich-
         text API, so this wraps a flat array of {text,bold} word runs
         itself, measuring each word's width in the correct weight. */
      const drawRich = (runs, x, y, maxWidth, fontSize, lineHeight, color) => {
        doc.setFontSize(fontSize);
        doc.setTextColor(color[0], color[1], color[2]);
        let cx = x, cy = y;
        runs.forEach((run) => {
          const words = String(run.text).split(' ').filter((w) => w.length);
          words.forEach((w) => {
            doc.setFont(undefined, run.bold ? 'bold' : 'normal');
            const piece = w + ' ';
            const pw = doc.getTextWidth(piece);
            if (cx + pw > x + maxWidth) { cy += lineHeight; cx = x; }
            doc.text(piece, cx, cy);
            cx += pw;
          });
        });
        doc.setFont(undefined, 'normal'); doc.setTextColor(0);
        return cy + lineHeight;
      };
      const B = (text) => ({ text, bold: true });
      const N = (text) => ({ text, bold: false });

      const pageFooter = (pageNum) => {
        doc.setFontSize(8); doc.setFont(undefined, 'normal'); doc.setTextColor(0);
        doc.text(`ARSELA MANAGEMENT ACCOUNTS | STRICTLY PRIVATE AND CONFIDENTIAL | ${pageNum}`, MARGIN, pageH - 26);
        doc.setTextColor(0);
      };
      const sectionHead = (title, subtitle) => {
        doc.setFontSize(19); doc.setFont(undefined, 'bold'); doc.setTextColor(0);
        doc.text(title, MARGIN, 72);
        doc.setFontSize(10); doc.setFont(undefined, 'normal'); doc.setTextColor(CHARCOAL[0], CHARCOAL[1], CHARCOAL[2]);
        doc.text(subtitle, MARGIN, 94, { maxWidth: pageW - MARGIN * 2 });
        doc.setTextColor(0);
        return 118;
      };
      const noDataLine = (msg, y) => {
        doc.setFontSize(10.5); doc.setFont(undefined, 'normal');
        doc.text(msg, MARGIN, y, { maxWidth: pageW - MARGIN * 2 });
      };
      // Shared striped-table options matching the reference's navy
      // header / banded body rows (no grid lines).
      const stripedTable = (opts) => doc.autoTable({
        margin: { left: MARGIN, right: MARGIN }, theme: 'striped',
        headStyles: { fillColor: NAVY, textColor: WHITE, fontStyle: 'bold', fontSize: 10, halign: 'left' },
        bodyStyles: { textColor: CHARCOAL, fontSize: 10, cellPadding: 6 },
        alternateRowStyles: { fillColor: BAND },
        ...opts,
      });

      /* ================================================================
         Page 1 — cover: company name, report title, period, FY/status
         badge, three Xero-basis disclosure lines, then a Contents list
         with page numbers — rebuilt to match the reference exactly
         (37pt title, explanatory basis lines, Contents heading). ======= */
      let y = 78;
      addLogo();
      doc.setFontSize(15); doc.setFont(undefined, 'bold'); doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
      doc.text(COMPANY_NAME, MARGIN, y);
      y += 52;
      doc.setFontSize(37); doc.setFont(undefined, 'bold');
      doc.text('Management Accounts', MARGIN, y);
      doc.setTextColor(0);
      y += 34;
      doc.setFontSize(14); doc.setFont(undefined, 'normal'); doc.setTextColor(CHARCOAL[0], CHARCOAL[1], CHARCOAL[2]);
      doc.text(`For the month ended ${periodEndLabel}`, MARGIN, y);
      y += 28;
      doc.setFontSize(11); doc.setFont(undefined, 'bold'); doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
      doc.text(`${fyLabelStr} | ${isPreliminary ? 'Preliminary' : 'Reconciled'}`, MARGIN, y);
      doc.setTextColor(0);
      y += 36;
      doc.setFontSize(11); doc.setFont(undefined, 'normal'); doc.setTextColor(CHARCOAL[0], CHARCOAL[1], CHARCOAL[2]);
      const coverBasisLines = [
        `The Xero accounts are presented to ${periodEndLabel}.`,
        statementDate
          ? `The latest imported Westpac statement balance is dated ${statementDate}.`
          : 'No Westpac bank statement has been imported for this period yet.',
        'The month-end bank position and payment schedule remain subject to confirmation.',
      ];
      coverBasisLines.forEach((l) => { doc.text(l, MARGIN, y, { maxWidth: pageW - MARGIN * 2 }); y += 16; });
      doc.setTextColor(0);
      y += 42;
      doc.setFontSize(14); doc.setFont(undefined, 'bold'); doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]);
      doc.text('Contents', MARGIN, y);
      doc.setTextColor(0);
      y += 42;
      const coverLines = [
        '1. Director\u2019s Summary', '2. Profit and Loss',
        '3. Cash Movement', '4. Balance Sheet',
        '5. Next 1\u20133 Months', '6. Items for Directors',
      ];
      doc.setFontSize(12); doc.setFont(undefined, 'normal'); doc.setTextColor(CHARCOAL[0], CHARCOAL[1], CHARCOAL[2]);
      coverLines.forEach((l, i) => {
        doc.text(l, MARGIN, y);
        doc.setFont(undefined, 'bold'); doc.setTextColor(NAVY[0], NAVY[1], NAVY[2]); doc.setFontSize(11);
        doc.text(String(i + 2), pageW - MARGIN, y, { align: 'right' });
        doc.setFont(undefined, 'normal'); doc.setTextColor(CHARCOAL[0], CHARCOAL[1], CHARCOAL[2]); doc.setFontSize(12);
        y += 39;
      });
      doc.setTextColor(0);
      pageFooter(1);

      /* ================================================================
         Section 1 — Director's Summary: November net loss, FY YTD net
         loss, closing Xero cash, latest Westpac statement balance,
         unreconciled withdrawals, closing equity — then a narrative
         Commentary (no separate "basis" callouts). ================ */
      doc.addPage();
      addLogo();
      y = sectionHead('1. Director\u2019s Summary', `For the month ended ${periodEndLabel}`);
      const curBSumTotals = latestBSum && latestBSum.totals ? latestBSum.totals : null;
      const closingBank = curBSumTotals ? curBSumTotals.totalClosing : (hasBankSummary ? bankTotalClosing : null);
      const priorClosingBank = priorMonthBSum && priorMonthBSum.totals ? priorMonthBSum.totals.totalClosing : null;
      const plT = latestPL && latestPL.totals ? latestPL.totals : null;
      const monthlyNetResult = plT ? -plT.totalExpenseYTD + plT.totalRevenueYTD - plT.totalCostOfSalesYTD : null;
      const priorMonthNetResult = priorMonthPL && priorMonthPL.totals ? (priorMonthPL.totals.totalRevenueYTD - priorMonthPL.totals.totalCostOfSalesYTD - priorMonthPL.totals.totalExpenseYTD) : null;
      const fyNetLossYTD = (() => {
        const series = fyMonthlySeries('profitAndLoss', monthKey);
        if (!series.length) return null;
        return series.reduce((a, m) => a + ((m.rec.totals.totalRevenueYTD || 0) - (m.rec.totals.totalCostOfSalesYTD || 0) - (m.rec.totals.totalExpenseYTD || 0)), 0);
      })();
      const closingEquity = (() => {
        const bsT = latestBS && latestBS.totals ? latestBS.totals : null;
        return bsT ? bsT.totalEquity : null;
      })();
      const wagesLineCur = latestPL ? (latestPL.rows || []).find((r) => /wages|salaries/i.test(r.account || '')) : null;
      const superLineCur = latestPL ? (latestPL.rows || []).find((r) => /superannuation/i.test(r.account || '')) : null;
      const monthlyWages = wagesLineCur ? Number(wagesLineCur.ytd) || 0 : null;
      const monthlySuper = superLineCur ? Number(superLineCur.ytd) || 0 : null;
      const fyStartLabel = fyStartKey ? `1 ${window.Store.fyLabel(reportMonthDate).replace('FY', '')}` : '1 July';
      const summary1Rows = [
        ['November net loss'.replace('November', monthLabel.split(' ')[0]), amt(monthlyNetResult != null ? -Math.abs(monthlyNetResult) : null),
          (changeVs(monthlyNetResult, priorMonthNetResult) === 0 || (monthlyNetResult != null && priorMonthNetResult != null && Math.abs(monthlyNetResult - priorMonthNetResult) < 1))
            ? `Unchanged from ${priorMonthShort}` : (monthlyNetResult != null && priorMonthNetResult != null ? `${amt(Math.abs(monthlyNetResult - priorMonthNetResult))} vs ${priorMonthShort}` : 'Not imported')],
        [`${fyLabelStr} year-to-date net loss`, amt(fyNetLossYTD != null ? -Math.abs(fyNetLossYTD) : null), `1 July to ${periodEndLabel}`],
        ['Closing cash in Xero', amt(closingBank), closingBank != null && priorClosingBank != null && Math.abs(closingBank - priorClosingBank) < 1
          ? `${periodEndShort} ledger balance. Unchanged from ${priorMonthShort}.` : `${periodEndShort} ledger balance.`],
        ['Latest Westpac statement balance', amt(statementBalance), statementDate || 'Not imported'],
        ['Unreconciled withdrawals', amt(unreconciledRows.length ? Math.abs(unreconciledRows.reduce((a, r) => a + (Number(r.amount) || 0), 0)) : 0),
          unreconciledRows.length ? `${unreconciledRows.length === 2 ? 'Two' : unreconciledRows.length} withdrawal${unreconciledRows.length === 1 ? '' : 's'} in the ${reconciliationDate || 'latest'} reconciliation` : 'None outstanding'],
        ['Closing equity', amt(closingEquity), `As at ${periodEndLabel}`],
      ];
      const boldSummaryIdx = [1, 3];
      stripedTable({
        startY: y,
        head: [['Metric', 'Amount (A$)', 'Basis']],
        body: summary1Rows,
        columnStyles: { 0: { cellWidth: 170 }, 1: { halign: 'right', cellWidth: 90 }, 2: { cellWidth: 'auto' } },
        didParseCell: (data) => {
          if (data.section === 'body' && boldSummaryIdx.includes(data.row.index)) {
            data.cell.styles.fontStyle = 'bold'; data.cell.styles.textColor = BLACK;
          }
        },
      });
      y = doc.lastAutoTable.finalY + 26;
      doc.setFontSize(12); doc.setFont(undefined, 'bold'); doc.setTextColor(0);
      doc.text('Commentary', MARGIN, y); y += 20;
      const hasRevenue = plT && plT.totalRevenueYTD > 0;
      const commentaryRuns1 = [];
      if (monthlyWages != null || monthlySuper != null) {
        commentaryRuns1.push(N(hasRevenue ? `${COMPANY_NAME} recorded trading revenue of ` : `${COMPANY_NAME} recorded no trading revenue. `));
        if (hasRevenue) commentaryRuns1.push(B(`${amt(plT.totalRevenueYTD)}. `));
        commentaryRuns1.push(N(`The ${monthLabel.split(' ')[0]} loss comprised wages and salaries of `));
        commentaryRuns1.push(B(`${amt(monthlyWages || 0)}`));
        commentaryRuns1.push(N(' and superannuation of '));
        commentaryRuns1.push(B(`${amt(monthlySuper || 0)}.`));
      } else {
        commentaryRuns1.push(N('Import this month\u2019s Profit & Loss from Data Imports to populate this commentary.'));
      }
      y = drawRich(commentaryRuns1, MARGIN, y, pageW - MARGIN * 2, 10, 15, BLACK);
      y += 6;
      const fundingGapV = (statementBalance != null && monthlyWages != null && monthlySuper != null)
        ? (monthlyWages + monthlySuper) * 3 - statementBalance : null;
      const commentaryRuns2 = [];
      if (fundingGapV != null) {
        commentaryRuns2.push(N('Using the latest Westpac balance and three months of wages and super at the ' + monthLabel.split(' ')[0] + ' run rate, the indicative funding gap is '));
        commentaryRuns2.push(B(`${amt(fundingGapV)}. `));
        commentaryRuns2.push(N('Confirm payment timing, payments made on Arsela\u2019s behalf and any committed funding before relying on the estimate.'));
      } else {
        commentaryRuns2.push(N('Import a Bank Reconciliation and Profit & Loss for this month to calculate an indicative funding gap.'));
      }
      y = drawRich(commentaryRuns2, MARGIN, y, pageW - MARGIN * 2, 10, 15, BLACK);
      y += 8;
      const apNote = (latestAP && latestAP.totals && latestAP.totals.totalOutstanding > 0)
        ? `Xero's aged payables extract listed ${amt(latestAP.totals.totalOutstanding)} outstanding. See page 7 for action items.`
        : `Xero's preliminary aged payables extract listed no outstanding supplier bills. Payroll and tax balances are shown on page 5.`;
      doc.setFontSize(9); doc.setFont(undefined, 'normal'); doc.setTextColor(CHARCOAL[0], CHARCOAL[1], CHARCOAL[2]);
      doc.text(apNote, MARGIN, y, { maxWidth: pageW - MARGIN * 2 });
      doc.setTextColor(0);
      pageFooter(2);

      /* ================================================================
         Section 2 — Profit and Loss: flat account list (no classification
         grouping) across four columns — this month / prior month / FY
         year-to-date / prior-FY year-to-date — matching the reference's
         exact 4-column cross-reference shape. */
      doc.addPage();
      addLogo();
      y = sectionHead('2. Profit and Loss', `Accrual basis. Financial year-to-date figures cover 1 July to ${periodEndDate.toLocaleDateString('en-AU', { day: 'numeric', month: 'long' })}.`);
      if (latestPL) {
        // FY-to-date per-account totals: sum every exact-month import on
        // file from July through the selected month (each import's
        // `ytd` field is really THAT month's own column value — see
        // DataImportsScreen's profitAndLoss schema comment).
        const fySeries = fyMonthlySeries('profitAndLoss', monthKey);
        const fyByAccount = {};
        fySeries.forEach((m) => { (m.rec.rows || []).forEach((r) => {
          const key = (r.account || '').trim();
          fyByAccount[key] = (fyByAccount[key] || 0) + (Number(r.ytd) || 0);
        }); });
        const priorByAccount = {};
        (priorMonthPL ? priorMonthPL.rows || [] : []).forEach((r) => { priorByAccount[(r.account || '').trim()] = Number(r.ytd) || 0; });
        const expenseRows = (latestPL.rows || [])
          .filter((r) => r.classification === 'Operating Expense' || r.classification === 'Other Expense' || r.classification === 'Cost of Sales')
          .sort((a, b) => (a.account || '').localeCompare(b.account || ''));
        const plBody = [['Gross profit', amt(plT.grossProfitYTD || 0), priorMonthPL ? amt(priorMonthPL.totals.grossProfitYTD || 0) : amt(0), amt(fySeries.reduce((a, m) => a + (m.rec.totals.grossProfitYTD || 0), 0)), priorYearPL ? amt(priorYearPL.totals.grossProfitYTD || 0) : '\u2014']];
        expenseRows.forEach((r) => {
          const acc = (r.account || '').trim();
          plBody.push([
            r.account,
            amt(Number(r.ytd) || 0),
            priorByAccount[acc] != null ? amt(priorByAccount[acc]) : amt(0),
            amt(fyByAccount[acc] || 0),
            '\u2014',
          ]);
        });
        const totalExpCur = plT.totalExpenseYTD || 0;
        const totalExpPrior = priorMonthPL && priorMonthPL.totals ? priorMonthPL.totals.totalExpenseYTD || 0 : 0;
        const totalExpFY = fySeries.reduce((a, m) => a + (m.rec.totals.totalExpenseYTD || 0), 0);
        plBody.push(['Total operating expenses', amt(totalExpCur), amt(totalExpPrior), amt(totalExpFY), '\u2014']);
        const netCur = -(monthlyNetResult != null ? Math.abs(monthlyNetResult) : totalExpCur);
        const netPrior = priorMonthNetResult != null ? -Math.abs(priorMonthNetResult) : -totalExpPrior;
        const netFY = fyNetLossYTD != null ? -Math.abs(fyNetLossYTD) : -totalExpFY;
        const priorYearNetLoss = priorYearEquity && priorYearEquity.totals ? priorYearEquity.totals.profitForPeriod : (priorYearPL && priorYearPL.totals ? priorYearPL.totals.netProfitYTD : null);
        plBody.push(['Net profit / (loss)', amt(netCur), amt(netPrior), amt(netFY), priorYearNetLoss != null ? amt(priorYearNetLoss) : '\u2014']);
        const boldPlIdx = [plBody.length - 2, plBody.length - 1];
        stripedTable({
          startY: y,
          head: [['Account', monthShort, priorMonthShort, `${fyLabelStr} YTD`, `${window.Store.fyLabel(new Date(reportMonthDate.getFullYear() - 1, reportMonthDate.getMonth(), 1))} YTD`]],
          body: plBody,
          styles: { fontSize: 9 },
          columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' } },
          didParseCell: (data) => {
            if (data.section === 'body' && boldPlIdx.includes(data.row.index)) {
              data.cell.styles.fontStyle = 'bold'; data.cell.styles.textColor = BLACK;
            }
          },
        });
        y = doc.lastAutoTable.finalY + 16;
        doc.setFontSize(9); doc.setFont(undefined, 'normal'); doc.setTextColor(CHARCOAL[0], CHARCOAL[1], CHARCOAL[2]);
        const priorYearRangeLabel = priorYearEquity ? priorYearEquity.period : `1 July to ${periodEndDate.toLocaleDateString('en-AU', { day: 'numeric', month: 'long' })} ${reportMonthDate.getFullYear() - 1}`;
        doc.text(`Amounts in Australian dollars. Prior-year net loss is from Xero\u2019s Movements in Equity report for ${priorYearRangeLabel}. The supplied P&L export has no prior-year expense breakdown.`, MARGIN, y, { maxWidth: pageW - MARGIN * 2 });
        doc.setTextColor(0);
      } else {
        noDataLine('No Profit & Loss has been imported for this period — import one from Data Imports to populate this section.', y);
      }
      pageFooter(3);

      /* ================================================================
         Section 3 — Cash Movement: Xero ledger cash (this month vs last)
         and the Westpac statement's own opening/transaction/closing
         lines — two small tables, matching the reference's structure. */
      doc.addPage();
      addLogo();
      y = sectionHead('3. Cash Movement', 'Xero ledger activity and the latest imported Westpac statement');
      if (curBSumTotals || latestCFA) {
        doc.setFontSize(12); doc.setFont(undefined, 'bold'); doc.setTextColor(0);
        doc.text('Xero ledger cash', MARGIN, y); y += 10;
        const openingCash = curBSumTotals ? curBSumTotals.totalOpening : null;
        const receivedFig = curBSumTotals ? curBSumTotals.totalReceived : null;
        const paidFig = curBSumTotals ? curBSumTotals.totalSpent : null;
        const netMoveFig = (receivedFig != null && paidFig != null) ? receivedFig - paidFig : null;
        const priorOpening = priorMonthBSum && priorMonthBSum.totals ? priorMonthBSum.totals.totalOpening : null;
        const priorReceived = priorMonthBSum && priorMonthBSum.totals ? priorMonthBSum.totals.totalReceived : null;
        const priorPaid = priorMonthBSum && priorMonthBSum.totals ? priorMonthBSum.totals.totalSpent : null;
        const priorNetMove = (priorReceived != null && priorPaid != null) ? priorReceived - priorPaid : null;
        stripedTable({
          startY: y + 8,
          head: [['Metric (A$)', monthShort, priorMonthShort]],
          body: [
            ['Opening cash', amt(openingCash), amt(priorOpening)],
            ['Receipts recorded in the bank ledger', amt(receivedFig), amt(priorReceived)],
            ['Payments recorded in the bank ledger', amt(paidFig != null ? -paidFig : null), amt(priorPaid != null ? -priorPaid : null)],
            ['Net movement', amt(netMoveFig), amt(priorNetMove)],
            ['Closing cash', amt(closingBank), amt(priorClosingBank)],
          ],
          columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' } },
          didParseCell: (data) => { if (data.section === 'body' && data.row.index === 4) { data.cell.styles.fontStyle = 'bold'; data.cell.styles.textColor = BLACK; } },
        });
        y = doc.lastAutoTable.finalY + 14;
        if (julyBSum && julyBSum.totals) {
          doc.setFontSize(9); doc.setFont(undefined, 'normal'); doc.setTextColor(CHARCOAL[0], CHARCOAL[1], CHARCOAL[2]);
          drawRich([N(`${fyLabelStr} opening cash in Xero was `), B(`${amt(julyBSum.totals.totalOpening)}`), N(` as at 30 June ${juneYear}.`)], MARGIN, y, pageW - MARGIN * 2, 9, 13, CHARCOAL);
          y += 10;
        }
        y += 14;
        doc.setFontSize(12); doc.setFont(undefined, 'bold'); doc.setTextColor(0);
        doc.text('Westpac statement movement', MARGIN, y); y += 10;
        const stmtRows = [];
        if (brMeta.openingBalance != null && brMeta.openingDate) {
          stmtRows.push(['Opening balance', brMeta.openingDate, amt(Number(brMeta.openingBalance))]);
        }
        unreconciledRows
          .filter((r) => { // only this statement period's lines, not older carried items
            if (!r.date) return true;
            const d = new Date(r.date);
            return d.getFullYear() === reportMonthDate.getFullYear() && d.getMonth() === reportMonthDate.getMonth();
          })
          .forEach((r) => {
            const d = r.date ? new Date(r.date).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' }) : '\u2014';
            stmtRows.push([friendlyTxnLabel(r.description), d, amt(Number(r.amount) || 0)]);
          });
        if (statementBalance != null) stmtRows.push(['Latest imported statement balance', statementDate || '\u2014', amt(statementBalance)]);
        if (stmtRows.length) {
          stripedTable({
            startY: y + 8,
            head: [['Statement activity', 'Date', 'Amount (A$)']],
            body: stmtRows,
            columnStyles: { 2: { halign: 'right' } },
            didParseCell: (data) => { if (data.section === 'body' && data.row.index === stmtRows.length - 1) { data.cell.styles.fontStyle = 'bold'; data.cell.styles.textColor = BLACK; } },
          });
          y = doc.lastAutoTable.finalY + 18;
        } else {
          y += 20;
        }
        const financingNow = latestCFA && latestCFA.totals ? latestCFA.totals.netFinancingYTD || 0 : null;
        doc.setFontSize(10); doc.setFont(undefined, 'normal'); doc.setTextColor(0);
        if (financingNow != null) {
          const runs3 = [
            N('Xero classifies '), B(`${amt(financingNow)}`), N(` under ${monthLabel.split(' ')[0]} financing activities in its Statement of Cash Flows. `),
            N('The amount should be cross-checked against the Xero Cash Summary and the shareholder loan ledger before being treated as confirmed funding.'),
          ];
          y = drawRich(runs3, MARGIN, y, pageW - MARGIN * 2, 10, 15, BLACK);
        }
        y += 8;
        doc.setFontSize(9); doc.setFont(undefined, 'normal'); doc.setTextColor(CHARCOAL[0], CHARCOAL[1], CHARCOAL[2]);
        doc.text('Based on Xero\u2019s Bank Summary, Statement of Cash Flows, Cash Summary and Bank Reconciliation.', MARGIN, y, { maxWidth: pageW - MARGIN * 2 });
        doc.setTextColor(0);
      } else {
        noDataLine('No Bank Summary / Statement of Cash Flows has been imported for this period — import one from Data Imports to populate this section.', y);
      }
      pageFooter(4);

      /* ================================================================
         Section 4 — Balance Sheet: Assets / Liabilities (current +
         non-current, each with its own subtotal) / Equity, this
         month-end vs 30 June (prior FY year-end) — then an Equity
         reconciliation paragraph (replaces the old "Key balances for
         directors" callout per the reference template). */
      doc.addPage();
      addLogo();
      y = sectionHead('4. Balance Sheet', `As at ${periodEndLabel}, compared with the previous financial year-end`);
      if (latestBS) {
        const curRows = latestBS.rows || [];
        const priorRows = (juneBS || priorYearBS) ? (juneBS || priorYearBS).rows || [] : [];
        const priorByKey = {}; priorRows.forEach((r) => { priorByKey[(r.account || '').trim().toLowerCase()] = r; });
        const bucketOf = (r) => r.currentBucket || (r.classification === 'Liability' ? 'current' : 'noncurrent');
        const bsBody = []; const boldBsIdx = [];
        const pushHeader = (label) => { boldBsIdx.push(bsBody.length); bsBody.push([label, '', '']); };
        const pushRow = (r) => {
          const p = priorByKey[(r.account || '').trim().toLowerCase()];
          bsBody.push([r.account, amt(Number(r.current) || 0), p ? amt(Number(p.current) || 0) : amt(0)]);
        };
        const pushSubtotal = (label, cur, prior) => { boldBsIdx.push(bsBody.length); bsBody.push([label, amt(cur), amt(prior)]); };
        // Assets
        pushHeader('Assets');
        const assetRows = curRows.filter((r) => r.classification === 'Asset');
        assetRows.forEach(pushRow);
        const totalAssetsCur = assetRows.reduce((a, r) => a + (Number(r.current) || 0), 0);
        const totalAssetsPrior = priorRows.filter((r) => r.classification === 'Asset').reduce((a, r) => a + (Number(r.current) || 0), 0);
        pushSubtotal('Total assets', totalAssetsCur, totalAssetsPrior);
        // Liabilities — current, then non-current, each with its own subtotal
        pushHeader('Liabilities');
        const liabRows = curRows.filter((r) => r.classification === 'Liability');
        const curLiab = liabRows.filter((r) => bucketOf(r) === 'current');
        const nonCurLiab = liabRows.filter((r) => bucketOf(r) === 'noncurrent');
        curLiab.forEach(pushRow);
        const totalCurLiabCur = curLiab.reduce((a, r) => a + (Number(r.current) || 0), 0);
        const totalCurLiabPrior = priorRows.filter((r) => r.classification === 'Liability' && bucketOf(r) === 'current').reduce((a, r) => a + (Number(r.current) || 0), 0);
        pushSubtotal('Total current liabilities', totalCurLiabCur, totalCurLiabPrior);
        nonCurLiab.forEach(pushRow);
        const totalLiabCur = liabRows.reduce((a, r) => a + (Number(r.current) || 0), 0);
        const totalLiabPrior = priorRows.filter((r) => r.classification === 'Liability').reduce((a, r) => a + (Number(r.current) || 0), 0);
        pushSubtotal('Total liabilities', totalLiabCur, totalLiabPrior);
        // Equity
        pushHeader('Equity');
        const equityRows = curRows.filter((r) => r.classification === 'Equity');
        equityRows.forEach(pushRow);
        const totalEquityCur = equityRows.reduce((a, r) => a + (Number(r.current) || 0), 0);
        const totalEquityPrior = priorRows.filter((r) => r.classification === 'Equity').reduce((a, r) => a + (Number(r.current) || 0), 0);
        pushSubtotal('Total equity / net assets', totalEquityCur, totalEquityPrior);

        stripedTable({
          startY: y,
          head: [['Account (A$)', periodEndShort, (juneBS ? juneShort : (priorYearBS ? priorYearBS.period + ' (last year)' : 'Not on file'))]],
          body: bsBody,
          styles: { fontSize: 9 },
          columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' } },
          didParseCell: (data) => {
            if (data.section === 'body' && boldBsIdx.includes(data.row.index)) { data.cell.styles.fontStyle = 'bold'; data.cell.styles.textColor = BLACK; }
          },
        });
        y = doc.lastAutoTable.finalY + 26;
        doc.setFontSize(12); doc.setFont(undefined, 'bold'); doc.setTextColor(0);
        doc.text('Equity reconciliation', MARGIN, y); y += 18;
        const openingEquity = totalEquityPrior;
        const ytdLossForEquity = fyNetLossYTD != null ? Math.abs(fyNetLossYTD) : Math.abs(totalEquityCur - openingEquity);
        const eqRuns = [
          N('Opening equity was negative '), B(`${amt(Math.abs(openingEquity))}. `),
          N(`The ${fyLabelStr} year-to-date loss of `), B(`${amt(ytdLossForEquity)} `),
          N('reduced closing equity to negative '), B(`${amt(Math.abs(totalEquityCur))}.`),
        ];
        y = drawRich(eqRuns, MARGIN, y, pageW - MARGIN * 2, 10, 15, BLACK);
        y += 10;
        const loansReceivable = assetRows.filter((r) => /loan to /i.test(r.account || '')).reduce((a, r) => a + (Number(r.current) || 0), 0);
        const payrollPayables = curLiab.filter((r) => /payg|superannuation|wages/i.test(r.account || '')).reduce((a, r) => a + (Number(r.current) || 0), 0);
        doc.setFontSize(9); doc.setFont(undefined, 'normal'); doc.setTextColor(CHARCOAL[0], CHARCOAL[1], CHARCOAL[2]);
        doc.text(`Related-party loans receivable total ${amt(loansReceivable)}. Wages, PAYG withholding and superannuation payable total ${amt(payrollPayables)} before the GST debit balance.`, MARGIN, y, { maxWidth: pageW - MARGIN * 2 });
        doc.setTextColor(0);
      } else {
        noDataLine('No Balance Sheet has been imported for this period — import one from Data Imports to populate this section.', y);
      }
      pageFooter(5);

      /* ================================================================
         Section 5 — Next 1–3 months. For a cost-centre entity (no AR/AP
         ledger — Arsela's actual status) this is a simple 3-row wages +
         super run-rate against the latest Westpac statement balance,
         matching the reference exactly; non-cost-centre entities keep
         the fuller AR/AP-aware forecast so this section still works for
         a future trading entity. */
      doc.addPage();
      addLogo();
      const next3MonthsStart = new Date(periodEndDate.getFullYear(), periodEndDate.getMonth() + 1, 1);
      const next3MonthsEnd = new Date(periodEndDate.getFullYear(), periodEndDate.getMonth() + 3, 1);
      const next3Label = `${next3MonthsStart.toLocaleDateString('en-AU', { month: 'long', year: 'numeric' })} to ${next3MonthsEnd.toLocaleDateString('en-AU', { month: 'long', year: 'numeric' })}`;
      y = sectionHead('5. Next 1\u20133 Months', `Indicative funding requirement for ${next3Label}`);
      const openingCashForEstimate = statementBalance != null ? statementBalance : (closingBank != null ? closingBank : (hasBankSummary ? bankTotalClosing : null));
      const openingCashBasisLabel = statementBalance != null
        ? `Latest imported Westpac balance, dated ${statementDate || periodEndShort}`
        : `Closing bank balance (${latestBSum ? latestBSum.period : monthLabel})`;
      if (isCostCentre) {
        const wages3 = monthlyWages != null ? monthlyWages * 3 : null;
        const super3 = monthlySuper != null ? monthlySuper * 3 : null;
        const estTotal = (wages3 != null && super3 != null) ? wages3 + super3 : null;
        const fundingGap5 = (estTotal != null && openingCashForEstimate != null) ? estTotal - openingCashForEstimate : null;
        const body5 = [
          ['Opening cash used for the estimate', openingCashBasisLabel, amt(openingCashForEstimate)],
          ['Estimated wages', `${monthLabel.split(' ')[0]} wages and salaries \u00d7 3`, wages3 != null ? amt(wages3) : 'Not imported'],
          ['Estimated superannuation', `${monthLabel.split(' ')[0]} superannuation \u00d7 3`, super3 != null ? amt(super3) : 'Not imported'],
          ['Estimated wages and superannuation', 'Three-month run rate', estTotal != null ? amt(estTotal) : 'Not imported'],
          ['Indicative funding gap', 'Estimated wages and superannuation less statement cash', fundingGap5 != null ? amt(fundingGap5) : 'Not answerable'],
        ];
        stripedTable({
          startY: y,
          head: [['Item', 'Basis', 'Amount (A$)']],
          body: body5,
          styles: { fontSize: 9.5 },
          columnStyles: { 2: { halign: 'right' } },
          didParseCell: (data) => { if (data.section === 'body' && (data.row.index === 3 || data.row.index === 4)) { data.cell.styles.fontStyle = 'bold'; data.cell.styles.textColor = BLACK; } },
        });
        y = doc.lastAutoTable.finalY + 26;
        doc.setFontSize(12); doc.setFont(undefined, 'bold'); doc.setTextColor(0);
        doc.text('Items to confirm before finalising the forecast', MARGIN, y); y += 18;
        doc.setFontSize(10); doc.setFont(undefined, 'normal');
        const CONFIRM_LINE_H = 14;
        const toConfirm1 = `Refresh opening cash using the ${periodEndShort} Westpac balance. Confirm what ${COMPANY_NAME} still needs to pay, the due dates for those amounts, and which payments were made on its behalf. Include any separately payable opening obligations, supplier bills and other commitments once confirmed. Check that PAYG on forecast wages is counted once.`;
        const toConfirm1Lines = doc.splitTextToSize(toConfirm1, pageW - MARGIN * 2);
        doc.text(toConfirm1Lines, MARGIN, y); y += toConfirm1Lines.length * CONFIRM_LINE_H + 12;
        const toConfirm2 = 'Confirm the amount and timing of any shareholder funding and show it as a separate cash receipt. The indicative gap above excludes those funding receipts and any additional obligations awaiting confirmation.';
        doc.text(doc.splitTextToSize(toConfirm2, pageW - MARGIN * 2), MARGIN, y);
      } else {
        // Non-cost-centre fallback — AR/AP-aware forecast.
        const expectedReceipts = arOutstanding;
        const monthlyOtherCommitted = apOutstanding;
        const totalCommittedNext = [monthlyWages, monthlySuper, monthlyOtherCommitted].some((v) => v != null)
          ? [monthlyWages, monthlySuper, monthlyOtherCommitted].reduce((a, v) => a + (v || 0), 0) * 3 : null;
        const fundingGap = (openingCashForEstimate != null && totalCommittedNext != null)
          ? (openingCashForEstimate + (expectedReceipts || 0)) - totalCommittedNext : null;
        stripedTable({
          startY: y,
          head: [['Item', 'Basis', 'Next ~3 months (A$)']],
          body: [
            ['Available cash today', openingCashBasisLabel, amt(openingCashForEstimate)],
            ['Expected cash receipts', arOutstanding != null ? `Aged Receivables (${latestAR ? latestAR.period : monthLabel})` : 'Not imported', amt(expectedReceipts)],
            ['Payroll (est., 3 \u00d7 latest month)', 'Latest P&L wages line \u00d7 3', monthlyWages != null ? amt(monthlyWages * 3) : 'Not imported'],
            ['Superannuation (est., 3 \u00d7 latest month)', 'Latest P&L super line \u00d7 3', monthlySuper != null ? amt(monthlySuper * 3) : 'Not imported'],
            ['Other committed payments (payables outstanding)', apOutstanding != null ? `Aged Payables (${latestAP ? latestAP.period : monthLabel})` : 'Not imported', amt(monthlyOtherCommitted)],
          ],
          styles: { fontSize: 9 },
          columnStyles: { 2: { halign: 'right' } },
        });
        y = doc.lastAutoTable.finalY + 18;
        stripedTable({
          startY: y, theme: 'plain',
          body: [['Projected funding gap / (surplus) over the next ~3 months', fundingGap != null ? amt(-fundingGap) : 'Not answerable']],
          bodyStyles: { fontStyle: 'bold', fillColor: fundingGap != null && fundingGap < 0 ? [255, 235, 235] : BAND, textColor: BLACK },
          columnStyles: { 1: { halign: 'right' } },
        });
      }
      pageFooter(6);

      /* ================================================================
         Section 6 — Items for Directors: Westpac reconciliation /
         Payroll and tax balances / Cash funding and timing / Month-end
         checks — fixed four-row Issue/Action table matching the
         reference's narrative, action-oriented tone. */
      doc.addPage();
      addLogo();
      y = sectionHead('6. Items for Directors', 'Bank reconciliation, month-end close and funding decisions');
      const unreconciledTotal = unreconciledRows.reduce((a, r) => a + Math.abs(Number(r.amount) || 0), 0);
      const unreconciledDesc = unreconciledRows.map((r) => {
        const d = r.date ? new Date(r.date).toLocaleDateString('en-AU', { day: 'numeric', month: 'long' }) : '';
        return `${amt(Math.abs(Number(r.amount) || 0))} on ${d}`;
      }).join(' and ');
      const westpacAction = unreconciledRows.length
        ? `Two withdrawals totalling ${amt(unreconciledTotal)} remain unreconciled in Xero. They are ${unreconciledDesc}. Review both entries and refresh the bank reconciliation as at ${periodEndLabel}.`
        : `No unreconciled statement lines were identified in the latest Bank Reconciliation. Confirm the reconciliation remains current as at ${periodEndLabel}.`;
      const items6 = [
        ['Westpac reconciliation', westpacAction],
        ['Payroll and tax balances', `Confirm payment status and due dates with Dayang. Check the ${statementDate ? 'latest' : ''} superannuation payment against the superannuation payable balance and identify any wages or PAYG paid on ${COMPANY_NAME}\u2019s behalf.`],
        ['Cash funding and timing', 'Confirm how much new funding is required, the date it is needed, and the repayment terms of the existing shareholder loan.'],
        ['Month-end checks', `Refresh the Westpac statement and aged payables at ${periodEndLabel}. Confirm the ${monthLabel.split(' ')[0]} financing classification and the balances used in the funding forecast.`],
      ];
      stripedTable({
        startY: y,
        head: [['Issue', 'Action']],
        body: items6,
        styles: { fontSize: 9.5, cellPadding: 7 },
        columnStyles: { 0: { cellWidth: 150, fontStyle: 'bold', textColor: BLACK } },
      });
      y = doc.lastAutoTable.finalY + 18;
      if (reconciliationDate && xeroLedgerBalance != null && statementBalance != null) {
        doc.setFontSize(9); doc.setFont(undefined, 'normal'); doc.setTextColor(CHARCOAL[0], CHARCOAL[1], CHARCOAL[2]);
        const diff = (brTotals ? brTotals.difference : 0) || 0;
        doc.text(`The reconciliation run dated ${reconciliationDate} bridges the ${amt(xeroLedgerBalance)} Xero ledger balance to the ${amt(statementBalance)} imported statement balance dated ${statementDate}. Its calculated balance difference is ${amt(diff)}.`, MARGIN, y, { maxWidth: pageW - MARGIN * 2 });
        doc.setTextColor(0);
      }
      pageFooter(7);

      const pdfFileName = `${COMPANY_NAME.replace(/[^A-Za-z0-9]+/g, '-')}-Management-Accounts-${monthLabel.replace(/\s+/g, '-')}.pdf`;
      if (mode === 'download') {
        doc.save(pdfFileName);
        window.Store.toast('7-page Management Accounts PDF exported', 'success');
      } else {
        // Preview mode: show the rendered PDF in-app first — the
        // director must be able to review every page before a file
        // ever hits their downloads folder.
        const blobUrl = doc.output('bloburl');
        setMgmtPdfPreview({ url: blobUrl, fileName: pdfFileName });
      }
    };

    return (
      <div>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
          <div>
            <div className="arsela-h1" style={{ fontSize: 20, letterSpacing: -0.3, display: 'flex', alignItems: 'center', gap: 10 }}>Monthly Director's Report — {monthLabel}{!isCurrentMonth && <ArsBadge tone="neutral" size="sm">Viewing past month</ArsBadge>}</div>
            <div style={{ fontSize: 13, color: 'var(--arsela-text-muted)', marginTop: 4 }}>Auto-compiled from live budget, approvals, CAPEX and cash flow data · prepared {dateLabel} · {FY_PERIOD_LABEL}</div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
            <ArsButton variant="secondary" size="md" icon={<IconExport size={15}/>} onClick={exportCSV}>Export CSV</ArsButton>
            <ArsButton variant="secondary" size="md" icon={<IconExport size={15}/>} onClick={exportPDF}>Export PDF (summary)</ArsButton>
            <ArsButton size="md" icon={<IconFile size={15}/>} onClick={() => exportManagementAccountsPDF('preview')}>Management Accounts PDF</ArsButton>
          </div>
        </div>

        {/* ---- Month-selector context banner (client ask, 2026-09-21):
            "director report - should be able to select by month". Only
            the Xero-import-backed sections below (three questions, Xero
            control checks, ledger activity) actually change with the
            month picker in the top bar — Budgets/Approvals/CAPEX/Cash
            Flow have no per-month history in their data model and
            always show the current live position, so that split is
            called out explicitly here to avoid any ambiguity. ---- */}
        {!isCurrentMonth && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', borderRadius: 10, marginBottom: 20,
            background: '#EEF3FF', border: '1px solid #D6E1FF',
          }}>
            <ArsBadge tone="neutral" dot size="sm">Historical view</ArsBadge>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--arsela-navy)' }}>
                Viewing Xero data for {monthLabel}{anyCarriedForward ? ' (some figures carried forward from the last import before this month)' : ''}
              </div>
              <div style={{ fontSize: 12, color: 'var(--arsela-text-muted)', marginTop: 2 }}>
                The three questions, Xero control checks and ledger activity below reflect {monthLabel}. Budgets, approvals, CAPEX and cash flow sections always show the current live position — those have no month-by-month history yet.
              </div>
            </div>
          </div>
        )}

        <div onClick={() => window.Router.go('/reconciliations')} title="Click to open the Reconciliations module" style={{
          display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', borderRadius: 10, cursor: 'pointer', marginBottom: 20,
          background: isPreliminary ? 'var(--arsela-warning-50)' : 'var(--arsela-success-50)',
          border: '1px solid ' + (isPreliminary ? 'var(--arsela-warning)' : 'var(--arsela-success)'),
        }}>
          <ArsBadge tone={isPreliminary ? 'warning' : 'success'} dot size="sm">{isPreliminary ? 'Preliminary' : 'Reconciled'}</ArsBadge>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--arsela-navy)' }}>
              {isPreliminary ? `Preliminary snapshot as at ${dateLabel} — not a closed-period report` : `Reconciled report for ${FY_PERIOD_LABEL}`}
            </div>
            <div style={{ fontSize: 12, color: 'var(--arsela-text-muted)', marginTop: 2 }}>
              Xero actuals reconciled through {latestActualsThrough || 'n/a'} · {unreconciledBudgets.length} of {budgets.length} budget line(s) pending reconciliation
              {brTotals && <> · {bankUnreconciledCount} bank item(s) unreconciled ({latestBR.period})</>} · {unpostedExpenses.length} approved expense(s) not yet posted in Xero.
            </div>
          </div>
        </div>

        {/* ---- Xero import sync/completeness banner (client ask,
            2026-08-26): "make sure it is recorded in all menu/panel,
            sync automatically" — every report imported via Data
            Imports flows into this screen automatically (no manual
            re-entry), but a report that has never been imported still
            cannot show real figures. This banner makes that visible
            and links straight to the hub for whatever is missing. ---- */}
        <div onClick={() => window.Router.go('/dataimports')} title="Click to open Data Imports" style={{
          display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', borderRadius: 10, cursor: 'pointer', marginBottom: 20,
          background: xeroImportedCount === xeroTypeList.length ? 'var(--arsela-success-50)' : '#EEF3FF',
          border: '1px solid ' + (xeroImportedCount === xeroTypeList.length ? 'var(--arsela-success)' : '#D6E1FF'),
        }}>
          <ArsBadge tone={xeroImportedCount === xeroTypeList.length ? 'success' : 'neutral'} dot size="sm">Xero sync</ArsBadge>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--arsela-navy)' }}>
              {xeroImportedCount} of {xeroTypeList.length} Xero report types imported and reflected below
            </div>
            <div style={{ fontSize: 12, color: 'var(--arsela-text-muted)', marginTop: 2 }}>
              {xeroMissing.length === 0
                ? 'Every Xero report type has been imported at least once — all sections below are live.'
                : `Not yet imported: ${xeroMissing.map((t) => t.label).join(', ')}. Import from Data Imports to populate the matching section(s) here.`}
            </div>
          </div>
        </div>

        <ArsCard style={{ marginBottom: 20 }}>
          <ArsSectionHeader title="Executive summary" subtitle={hasBudgets ? `All figures below are labelled by basis — Actual = reconciled Xero data only` : `No Budgets module entries yet — figures below are sourced directly from the latest imported Xero reports instead`}/>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 16 }}>
            <div>
              <div style={{ fontSize: 11, color: 'var(--arsela-text-muted)', fontWeight: 700, letterSpacing: 0.4, textTransform: 'uppercase' }}>Xero actuals (reconciled)</div>
              {xeroActualsBasis != null ? (
                <>
                  {/* 2026-08-30: real Xero figures are AUD and must use
                      fmtAUD (no conversion) — fmtMYR would silently shrink
                      them by the MYR->AUD display rate. hasBudgets=true
                      keeps fmtMYR since that basis is the internal Budget
                      module (MYR-denominated). */}
                  <div className="arsela-num" style={{ fontSize: 22, fontWeight: 700, color: 'var(--arsela-navy)', marginTop: 6 }}>{hasBudgets ? fmtMYR(xeroActualsBasis, { compact: true }) : fmtAUD(xeroActualsBasis, { compact: true })}</div>
                  <div style={{ fontSize: 11, color: 'var(--arsela-text-muted)', marginTop: 2 }}>{xeroActualsSourceLabel}</div>
                </>
              ) : (
                <div style={{ marginTop: 8 }}>
                  <ArsBadge tone="neutral" size="sm">Not answerable yet</ArsBadge>
                  <div style={{ fontSize: 10.5, color: 'var(--arsela-text-muted)', marginTop: 6 }}>Add budgets or import a Profit &amp; Loss.</div>
                </div>
              )}
            </div>
            <div>
              <div style={{ fontSize: 11, color: 'var(--arsela-text-muted)', fontWeight: 700, letterSpacing: 0.4, textTransform: 'uppercase' }}>Open commitments</div>
              {openCommitmentsBasis != null ? (
                <>
                  <div className="arsela-num" style={{ fontSize: 22, fontWeight: 700, color: 'var(--arsela-navy)', marginTop: 6 }}>{hasBudgets ? fmtMYR(openCommitmentsBasis, { compact: true }) : fmtAUD(openCommitmentsBasis, { compact: true })}</div>
                  <div style={{ fontSize: 11, color: 'var(--arsela-text-muted)', marginTop: 2 }}>{openCommitmentsSourceLabel}</div>
                </>
              ) : (
                <div style={{ marginTop: 8 }}>
                  <ArsBadge tone="neutral" size="sm">Not answerable yet</ArsBadge>
                  <div style={{ fontSize: 10.5, color: 'var(--arsela-text-muted)', marginTop: 6 }}>Add budgets or import Aged Payables.</div>
                </div>
              )}
            </div>
            <div>
              <div style={{ fontSize: 11, color: 'var(--arsela-text-muted)', fontWeight: 700, letterSpacing: 0.4, textTransform: 'uppercase' }}>Actual + commitments</div>
              {actualPlusCommitmentsBasis != null ? (
                <>
                  <div className="arsela-num" style={{ fontSize: 22, fontWeight: 700, color: 'var(--arsela-navy)', marginTop: 6 }}>{hasBudgets ? fmtMYR(actualPlusCommitmentsBasis, { compact: true }) : fmtAUD(actualPlusCommitmentsBasis, { compact: true })}</div>
                  <div style={{ fontSize: 11, color: 'var(--arsela-text-muted)', marginTop: 2 }}>{hasBudgets ? `vs ${fmtMYR(totalAllocated, { compact: true })} allocated` : 'Xero actuals + payables (no budget plan to compare against)'}</div>
                </>
              ) : (
                <div style={{ marginTop: 8 }}>
                  <ArsBadge tone="neutral" size="sm">Not answerable yet</ArsBadge>
                  <div style={{ fontSize: 10.5, color: 'var(--arsela-text-muted)', marginTop: 6 }}>Add budgets or import P&amp;L / Aged Payables.</div>
                </div>
              )}
            </div>
            <div>
              <div style={{ fontSize: 11, color: 'var(--arsela-text-muted)', fontWeight: 700, letterSpacing: 0.4, textTransform: 'uppercase' }}>Forecast final cost</div>
              {forecastFinalBasis != null ? (
                <>
                  <div className="arsela-num" style={{ fontSize: 22, fontWeight: 700, color: hasBudgets && totalForecastFinal > totalAllocated ? 'var(--danger)' : 'var(--arsela-navy)', marginTop: 6 }}>{hasBudgets ? fmtMYR(forecastFinalBasis, { compact: true }) : fmtAUD(forecastFinalBasis, { compact: true })}</div>
                  <div style={{ fontSize: 11, color: 'var(--arsela-text-muted)', marginTop: 2 }}>{forecastFinalSourceLabel}</div>
                </>
              ) : (
                <div style={{ marginTop: 8 }}>
                  <ArsBadge tone="neutral" size="sm">Hidden</ArsBadge>
                  <div style={{ fontSize: 10.5, color: 'var(--arsela-text-muted)', marginTop: 6 }}>{forecastFinalHiddenReason}</div>
                </div>
              )}
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, paddingTop: 14, borderTop: '1px solid var(--arsela-border)' }}>
            <div>
              <div style={{ fontSize: 11, color: 'var(--arsela-text-muted)', fontWeight: 700, letterSpacing: 0.4, textTransform: 'uppercase' }}>Actual vs budget-to-date</div>
              {varianceToDateBasis != null ? (
                <div className="arsela-num" style={{ fontSize: 20, fontWeight: 700, color: varianceToDateBasis > 0 ? 'var(--danger)' : 'var(--success)', marginTop: 6 }}>{varianceToDateBasis >= 0 ? '+' : '−'}{hasBudgets ? fmtMYR(Math.abs(varianceToDateBasis), { compact: true }) : fmtAUD(Math.abs(varianceToDateBasis), { compact: true })}</div>
              ) : (
                <div style={{ marginTop: 8 }}>
                  <ArsBadge tone="neutral" size="sm">No plan to compare</ArsBadge>
                  <div style={{ fontSize: 10.5, color: 'var(--arsela-text-muted)', marginTop: 6 }}>Add budgets to see a plan-vs-actual variance here.</div>
                </div>
              )}
            </div>
            <div>
              <div style={{ fontSize: 11, color: 'var(--arsela-text-muted)', fontWeight: 700, letterSpacing: 0.4, textTransform: 'uppercase' }}>Pending approvals</div>
              <div className="arsela-num" style={{ fontSize: 20, fontWeight: 700, color: 'var(--arsela-navy)', marginTop: 6 }}>{pendingApprovals.length}<span style={{ fontSize: 13, fontWeight: 500, color: 'var(--arsela-text-muted)' }}> ({fmtMYR(pendingApprovalValue, { compact: true })})</span></div>
            </div>
            <div>
              <div style={{ fontSize: 11, color: 'var(--arsela-text-muted)', fontWeight: 700, letterSpacing: 0.4, textTransform: 'uppercase' }}>Cash flow scenario</div>
              <div className="arsela-num" style={{ fontSize: 16, fontWeight: 700, color: 'var(--arsela-navy)', marginTop: 6 }}>{activeScenario.n || 'Base case'}</div>
            </div>
            <div>
              <div style={{ fontSize: 11, color: 'var(--arsela-text-muted)', fontWeight: 700, letterSpacing: 0.4, textTransform: 'uppercase' }}>Reconciliation status</div>
              <div className="arsela-num" style={{ fontSize: 16, fontWeight: 700, color: combinedPendingCount === 0 ? 'var(--success)' : 'var(--warning)', marginTop: 6 }}>{combinedReconLabel}</div>
            </div>
          </div>
        </ArsCard>

        {/* ---- The three questions the director's report must answer
            (client ask, 2026-08-19): where the money is coming from, do
            we have enough to cover expenses, and are we solvent. Each
            card pulls from the latest imported Xero report where one
            exists, and shows an honest "import to see this" empty state
            otherwise — never a fabricated number. ---- */}
        <ArsCard style={{ marginBottom: 20 }}>
          <ArsSectionHeader title="The three questions this report must answer" subtitle="Money source · expense coverage · solvency — each backed by the latest imported Xero report"/>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>

            {/* Q1 — where's the money coming from. Client feedback
                (2026-08-30): for a cost-centre entity, revenue alone
                is the wrong lens — this now also surfaces financing
                inflows (shareholder/parent injections, intercompany
                funding, loans drawn) from the imported Cash Flow
                Actuals report, kept as a clearly separate line from
                trading revenue. */}
            <div onClick={() => window.Router.go('/dataimports')} style={{ cursor: 'pointer', border: '1px solid var(--arsela-border)', borderRadius: 10, padding: 16 }} title="Click to import or review Profit &amp; Loss / Cash Flow Actuals">
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--arsela-text-muted)', textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 4 }}>Where's the money coming from?</div>
              {hasMoneySourceData ? (
                <>
                  <div className="arsela-num" style={{ fontSize: 22, fontWeight: 700, color: 'var(--success)', marginTop: 6 }}>{fmtAUD(totalMoneyInYTD, { compact: true })}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--arsela-text-muted)', marginTop: 2 }}>
                    {isCostCentreFunded ? 'Total funding (YTD) — funded by financing, not trading revenue' : 'Total revenue + financing inflows (YTD)'}
                  </div>
                  <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                      <span style={{ color: 'var(--arsela-text-muted)', fontWeight: 600 }}>Trading revenue{latestPL ? ` (${latestPL.period})` : ''}</span>
                      <span className="arsela-num" style={{ fontWeight: 700, flexShrink: 0, color: 'var(--arsela-navy)' }}>{latestPL ? fmtAUD(totalRevenueYTD, { compact: true }) : 'Not imported'}</span>
                    </div>
                    {revenueBySource.slice(0, 2).map((r, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, paddingLeft: 10 }}>
                        <span style={{ color: 'var(--arsela-text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginRight: 8 }}>{r.account}</span>
                        <span className="arsela-num" style={{ flexShrink: 0, color: 'var(--arsela-text-muted)' }}>{fmtAUD(r.ytd, { compact: true })}</span>
                      </div>
                    ))}
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, paddingTop: 6, borderTop: '1px solid var(--arsela-border)' }}>
                      <span style={{ color: 'var(--arsela-text-muted)', fontWeight: 600 }}>Financing inflows{hasFinancingData ? ` (${latestCFA.period})` : ''}</span>
                      <span className="arsela-num" style={{ fontWeight: 700, flexShrink: 0, color: 'var(--arsela-navy)' }}>{hasFinancingData ? fmtAUD(totalFinancingInflowYTD, { compact: true }) : 'Not imported'}</span>
                    </div>
                    {financingInflowLines.slice(0, 2).map((r, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, paddingLeft: 10 }}>
                        <span style={{ color: 'var(--arsela-text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginRight: 8 }}>{r.description}</span>
                        <span className="arsela-num" style={{ flexShrink: 0, color: 'var(--arsela-text-muted)' }}>{fmtAUD(r.amount, { compact: true })}</span>
                      </div>
                    ))}
                    {hasFinancingData && financingInflowLines.length === 0 && <div style={{ fontSize: 11, color: 'var(--arsela-text-muted)', paddingLeft: 10 }}>No financing inflow lines in the imported Cash Flow Actuals.</div>}
                    {!latestPL && !hasFinancingData && <div style={{ fontSize: 11.5, color: 'var(--arsela-text-muted)' }}>No revenue lines found and no financing data imported.</div>}
                  </div>
                </>
              ) : (
                <div style={{ marginTop: 8 }}>
                  <ArsBadge tone="neutral" size="sm">Not answerable yet</ArsBadge>
                  <div style={{ fontSize: 12, color: 'var(--arsela-text-muted)', marginTop: 8, lineHeight: 1.5 }}>Import a Profit &amp; Loss (trading revenue) and/or Cash Flow Actuals (financing inflows — shareholder/parent funding, loans) from Xero to see where the money is coming from.</div>
                </div>
              )}
            </div>

            {/* Q2 — do we have enough to cover our expenses. Item 6 fix:
                now a DATED 13-week cash projection (opening cash +
                confirmed funding vs payroll/super/payables due),
                showing the projected low point and, if it goes
                negative, the exact date — not a single point-in-time
                balance check. */}
            <div onClick={() => window.Router.go(fundingGapProjection ? '/dataimports' : '/cashflow')} style={{ cursor: 'pointer', border: '1px solid var(--arsela-border)', borderRadius: 10, padding: 16 }} title="Click to review the underlying data">
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--arsela-text-muted)', textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 4 }}>Enough to cover our expenses?</div>
              {canCoverExpenses != null ? (
                <>
                  <div style={{ fontSize: 18, fontWeight: 700, color: canCoverExpenses ? 'var(--success)' : 'var(--danger)', marginTop: 6 }}>
                    {canCoverExpenses ? 'Yes — covered over next 13 weeks' : 'At risk — funding gap ahead'}
                  </div>
                  {fundingGapProjection ? (
                    <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--arsela-text-muted)' }}>Cash today ({asAtLabel(latestBSum)})</span><span className="arsela-num" style={{ fontWeight: 700, color: 'var(--arsela-navy)' }}>{fmtAUD(fundingGapProjection.openingCash, { compact: true })}</span></div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--arsela-text-muted)' }}>Payables due now (Aged Payables)</span><span className="arsela-num" style={{ fontWeight: 700, color: 'var(--arsela-navy)' }}>{latestAP ? fmtAUD(fundingGapProjection.apDueNow, { compact: true }) : (isCostCentre ? arApNotApplicableLabel : 'Not imported')}</span></div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--arsela-text-muted)' }}>Est. weekly payroll + super</span><span className="arsela-num" style={{ fontWeight: 700, color: 'var(--arsela-navy)' }}>{fundingGapProjection.hasPayrollData ? fmtAUD(fundingGapProjection.weeklyPayroll + fundingGapProjection.weeklySuper, { compact: true }) : 'Not imported'}</span></div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 6, borderTop: '1px solid var(--arsela-border)' }}><span style={{ color: 'var(--arsela-text-muted)' }}>Projected low point (next 13 wks)</span><span className="arsela-num" style={{ fontWeight: 700, color: fundingGapProjection.lowPoint >= 0 ? 'var(--success)' : 'var(--danger)' }}>{fmtAUD(fundingGapProjection.lowPoint, { compact: true })}</span></div>
                      <div style={{ fontSize: 11.5, color: 'var(--arsela-text-muted)', marginTop: 2 }}>
                        {fundingGapProjection.shortfallDate
                          ? `Cash is projected to run short around ${fundingGapProjection.shortfallDate}.`
                          : `Projected low point around ${fundingGapProjection.lowPointDate}.`}
                        {!fundingGapProjection.hasPayrollData && ' Payroll/super estimate not available — import a Profit & Loss to refine this.'}
                        {!latestAR && (isCostCentre ? ' Aged Receivables not applicable (cost centre) — confirmed funding tracked via shareholder/group loans instead.' : ' No Aged Receivables imported — confirmed funding not included.')}
                      </div>
                    </div>
                  ) : (
                    <div style={{ fontSize: 11.5, color: 'var(--arsela-text-muted)', marginTop: 8, lineHeight: 1.5 }}>Based on the budget-derived cash flow model (no Bank Summary imported yet). Minimum projected balance {cf ? curLabel(cf.minCash) : '—'}.</div>
                  )}
                </>
              ) : (
                <div style={{ marginTop: 8 }}>
                  <ArsBadge tone="neutral" size="sm">Not answerable yet</ArsBadge>
                  <div style={{ fontSize: 12, color: 'var(--arsela-text-muted)', marginTop: 8, lineHeight: 1.5 }}>Import a Bank Summary (cash on hand) and Profit &amp; Loss (payroll/super) to see a dated funding-gap projection here.</div>
                </div>
              )}
            </div>

            {/* Q3 — are we solvent */}
            <div onClick={() => window.Router.go('/dataimports')} style={{ cursor: 'pointer', border: '1px solid var(--arsela-border)', borderRadius: 10, padding: 16 }} title="Click to import or review the Balance Sheet">
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--arsela-text-muted)', textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 4 }}>Are we solvent?</div>
              {/* 2026-11-28 fix (client report: "dangerous unconditional
                  'Insolvent' claim from a partial balance-sheet import")
                  -- only assert Solvent/Insolvent when the imported
                  Balance Sheet actually balances (bsTotals.isBalanced:
                  Assets = Liabilities + Equity, within rounding
                  tolerance). A partial/malformed import (e.g. only the
                  Liabilities section pasted in) is flagged as unreliable
                  instead of a solvency verdict being asserted from it. */}
              {bsTotals ? (
                bsTotals.isBalanced ? (
                  <>
                    <div style={{ fontSize: 18, fontWeight: 700, color: realSolvent ? 'var(--success)' : 'var(--danger)', marginTop: 6 }}>
                      {realSolvent ? 'Solvent' : 'Insolvent — liabilities exceed assets'}
                    </div>
                    <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--arsela-text-muted)' }}>Total assets</span><span className="arsela-num" style={{ fontWeight: 700, color: 'var(--arsela-navy)' }}>{fmtAUD(bsTotals.totalAssets, { compact: true })}</span></div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--arsela-text-muted)' }}>Total liabilities</span><span className="arsela-num" style={{ fontWeight: 700, color: 'var(--arsela-navy)' }}>{fmtAUD(bsTotals.totalLiabilities, { compact: true })}</span></div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 6, borderTop: '1px solid var(--arsela-border)' }}><span style={{ color: 'var(--arsela-text-muted)' }}>Working capital</span><span className="arsela-num" style={{ fontWeight: 700, color: workingCapital >= 0 ? 'var(--success)' : 'var(--danger)' }}>{fmtAUD(workingCapital, { compact: true })}</span></div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--arsela-text-muted)' }}>Current ratio</span><span className="arsela-num" style={{ fontWeight: 700, color: currentRatio >= 1 ? 'var(--success)' : 'var(--danger)' }}>{currentRatio != null ? currentRatio.toFixed(2) + 'x' : '—'}</span></div>
                    </div>
                    {/* Item 2 fix: flags carried-forward Balance Sheet
                        data explicitly instead of just naming the period. */}
                    <div style={{ fontSize: 10.5, color: asAtTone(latestBS), fontWeight: latestBS.isExactMonth === false ? 700 : 400, marginTop: 8 }}>Balance Sheet {asAtLabel(latestBS)}</div>
                  </>
                ) : (
                  <div style={{ marginTop: 8 }}>
                    <ArsBadge tone="warning" size="sm">Import incomplete</ArsBadge>
                    <div style={{ fontSize: 12, color: 'var(--arsela-text-muted)', marginTop: 8, lineHeight: 1.5 }}>
                      This Balance Sheet import doesn't balance (Assets {fmtAUD(bsTotals.totalAssets, { compact: true })} ≠ Liabilities {fmtAUD(bsTotals.totalLiabilities, { compact: true })} + Equity {fmtAUD(bsTotals.totalEquity, { compact: true })}), so a Solvent/Insolvent verdict can't be asserted from it. Re-check the export for missing sections and re-import.
                    </div>
                  </div>
                )
              ) : (
                <div style={{ marginTop: 8 }}>
                  <ArsBadge tone={solvent ? 'warning' : 'danger'} size="sm">{solvent ? 'Proxy only — not confirmed' : 'At risk (proxy)'}</ArsBadge>
                  <div style={{ fontSize: 12, color: 'var(--arsela-text-muted)', marginTop: 8, lineHeight: 1.5 }}>No Balance Sheet imported yet — showing the cash-runway proxy only ({!solvent ? 'projected balance may go negative' : withinRunwayThreshold ? 'within comfort threshold' : 'below comfort threshold'}). Import a Balance Sheet for a real assets-vs-liabilities answer.</div>
                </div>
              )}
            </div>
          </div>
        </ArsCard>

        {/* ---- Xero control checks (client ask, 2026-08-26): Trial
            Balance, Bank Reconciliation, Bank Summary and General
            Ledger/Account Transactions activity — the five report
            types that previously had NO Director's Report presence at
            all despite being fully importable in Data Imports. ---- */}
        <ArsCard style={{ marginBottom: 20 }}>
          <ArsSectionHeader title="Xero control checks" subtitle="Trial Balance · Bank Reconciliation · Bank Summary · ledger activity — each from the latest import"/>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 16 }}>

            {/* Trial Balance control check */}
            <div onClick={() => window.Router.go('/dataimports')} style={{ cursor: 'pointer', border: '1px solid var(--arsela-border)', borderRadius: 10, padding: 16 }} title="Click to import or review the Trial Balance">
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--arsela-text-muted)', textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 4 }}>Trial Balance</div>
              {tbTotals ? (
                <>
                  <div style={{ fontSize: 16, fontWeight: 700, color: tbTotals.balanced ? 'var(--success)' : 'var(--danger)', marginTop: 6 }}>
                    {tbTotals.balanced ? 'Balanced' : 'Out of balance'}
                  </div>
                  <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11.5 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--arsela-text-muted)' }}>Debit</span><span className="arsela-num" style={{ fontWeight: 700, color: 'var(--arsela-navy)' }}>{fmtAUD(tbTotals.totalDebit, { compact: true })}</span></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--arsela-text-muted)' }}>Credit</span><span className="arsela-num" style={{ fontWeight: 700, color: 'var(--arsela-navy)' }}>{fmtAUD(tbTotals.totalCredit, { compact: true })}</span></div>
                  </div>
                  <div style={{ fontSize: 10.5, color: 'var(--arsela-text-muted)', marginTop: 8 }}>{latestTB.period}</div>
                </>
              ) : (
                <div style={{ marginTop: 8 }}>
                  <ArsBadge tone="neutral" size="sm">Not imported</ArsBadge>
                  <div style={{ fontSize: 11.5, color: 'var(--arsela-text-muted)', marginTop: 8, lineHeight: 1.5 }}>Import a Trial Balance to confirm ApexFin agrees with Xero.</div>
                </div>
              )}
            </div>

            {/* Bank Reconciliation status */}
            <div onClick={() => window.Router.go(brTotals ? '/reconciliations' : '/dataimports')} style={{ cursor: 'pointer', border: '1px solid var(--arsela-border)', borderRadius: 10, padding: 16 }} title="Click to open Reconciliations">
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--arsela-text-muted)', textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 4 }}>Bank Reconciliation</div>
              {brTotals ? (
                <>
                  <div style={{ fontSize: 16, fontWeight: 700, color: brTotals.unreconciledCount === 0 ? 'var(--success)' : 'var(--warning)', marginTop: 6 }}>
                    {brTotals.unreconciledCount === 0 ? 'Fully reconciled' : `${brTotals.unreconciledCount} unreconciled`}
                  </div>
                  <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11.5 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--arsela-text-muted)' }}>Xero balance</span><span className="arsela-num" style={{ fontWeight: 700, color: 'var(--arsela-navy)' }}>{fmtAUD(brTotals.xeroBalance, { compact: true })}</span></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--arsela-text-muted)' }}>Difference</span><span className="arsela-num" style={{ fontWeight: 700, color: Math.abs(brTotals.difference) < 1 ? 'var(--success)' : 'var(--danger)' }}>{fmtAUD(brTotals.difference, { compact: true })}</span></div>
                  </div>
                  {/* Item 2 fix: explicit "as at" date on this figure,
                      flagged if it's a carried-forward (non-exact-month)
                      snapshot rather than an exact match for the month
                      selected in the report header \u2014 this is the exact
                      "bank reconciliation is dated 22 July" scenario the
                      director flagged when viewing a September report. */}
                  <div style={{ fontSize: 10.5, color: asAtTone(latestBR), fontWeight: latestBR.isExactMonth === false ? 700 : 400, marginTop: 8 }}>{asAtLabel(latestBR)}</div>
                </>
              ) : (
                <div style={{ marginTop: 8 }}>
                  <ArsBadge tone="neutral" size="sm">Not imported</ArsBadge>
                  <div style={{ fontSize: 11.5, color: 'var(--arsela-text-muted)', marginTop: 8, lineHeight: 1.5 }}>Import a Bank Reconciliation report to confirm the bank account balance.</div>
                </div>
              )}
            </div>

            {/* Bank Summary */}
            <div onClick={() => window.Router.go('/dataimports')} style={{ cursor: 'pointer', border: '1px solid var(--arsela-border)', borderRadius: 10, padding: 16 }} title="Click to import or review the Bank Summary">
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--arsela-text-muted)', textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 4 }}>Bank Summary</div>
              {latestBSum && latestBSum.totals ? (
                <>
                  <div className="arsela-num" style={{ fontSize: 18, fontWeight: 700, color: 'var(--arsela-navy)', marginTop: 6 }}>{fmtAUD(latestBSum.totals.totalClosing, { compact: true })}</div>
                  <div style={{ fontSize: 11, color: 'var(--arsela-text-muted)', marginTop: 2 }}>Total closing balance · {latestBSum.totals.accountCount} account(s)</div>
                  <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11.5 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--arsela-text-muted)' }}>Cash received</span><span className="arsela-num" style={{ fontWeight: 700, color: 'var(--success)' }}>{fmtAUD(latestBSum.totals.totalReceived, { compact: true })}</span></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--arsela-text-muted)' }}>Cash spent</span><span className="arsela-num" style={{ fontWeight: 700, color: 'var(--danger)' }}>{fmtAUD(latestBSum.totals.totalSpent, { compact: true })}</span></div>
                  </div>
                  <div style={{ fontSize: 10.5, color: 'var(--arsela-text-muted)', marginTop: 8 }}>{latestBSum.period}</div>
                </>
              ) : (
                <div style={{ marginTop: 8 }}>
                  <ArsBadge tone="neutral" size="sm">Not imported</ArsBadge>
                  <div style={{ fontSize: 11.5, color: 'var(--arsela-text-muted)', marginTop: 8, lineHeight: 1.5 }}>Import a Bank Summary for the real cash position (used in Q2 above).</div>
                </div>
              )}
            </div>

            {/* General Ledger / Account Transactions activity */}
            <div onClick={() => window.Router.go(latestGL ? '/reconciliations' : '/dataimports')} style={{ cursor: 'pointer', border: '1px solid var(--arsela-border)', borderRadius: 10, padding: 16 }} title="Click to review ledger activity">
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--arsela-text-muted)', textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 4 }}>{ledgerLabel || 'Ledger activity'}</div>
              {ledgerTotals ? (
                <>
                  <div className="arsela-num" style={{ fontSize: 18, fontWeight: 700, color: 'var(--arsela-navy)', marginTop: 6 }}>{ledgerTotals.rowCount} lines</div>
                  <div style={{ fontSize: 11, color: 'var(--arsela-text-muted)', marginTop: 2 }}>{ledgerTotals.accountCount} account(s) touched</div>
                  <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11.5 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--arsela-text-muted)' }}>Total debit</span><span className="arsela-num" style={{ fontWeight: 700, color: 'var(--arsela-navy)' }}>{fmtAUD(ledgerTotals.totalDebit, { compact: true })}</span></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--arsela-text-muted)' }}>Total credit</span><span className="arsela-num" style={{ fontWeight: 700, color: 'var(--arsela-navy)' }}>{fmtAUD(ledgerTotals.totalCredit, { compact: true })}</span></div>
                  </div>
                  <div style={{ fontSize: 10.5, color: 'var(--arsela-text-muted)', marginTop: 8 }}>{ledgerSource.period}</div>
                </>
              ) : (
                <div style={{ marginTop: 8 }}>
                  <ArsBadge tone="neutral" size="sm">Not imported</ArsBadge>
                  <div style={{ fontSize: 11.5, color: 'var(--arsela-text-muted)', marginTop: 8, lineHeight: 1.5 }}>Import General Ledger Detail or Account Transactions for transaction-level activity.</div>
                </div>
              )}
            </div>
          </div>
        </ArsCard>

        <MonthlyTrendSection/>

        <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 16, marginBottom: 20 }}>
          <ArsCard padded={false}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--arsela-border)' }}>
              <ArsSectionHeader title="Department budget performance" subtitle="Click a row to open that department's budget"/>
            </div>
            <div style={{ maxHeight: 320, overflowY: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ textAlign: 'left', color: 'var(--arsela-text-muted)', fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.4 }}>
                    <th style={{ padding: '8px 20px' }}>Department</th>
                    <th style={{ padding: '8px 12px', textAlign: 'right' }}>Actual (recon.)</th>
                    <th style={{ padding: '8px 12px', textAlign: 'right' }}>+ Committed</th>
                    <th style={{ padding: '8px 12px', textAlign: 'right' }}>Fcst variance</th>
                    <th style={{ padding: '8px 20px' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {deptRows.map((d) => (
                    <tr key={d.dept} onClick={() => window.Router.go('/budgets')} style={{ cursor: 'pointer', borderTop: '1px solid var(--arsela-border)' }}>
                      <td style={{ padding: '10px 20px', fontWeight: 600, color: 'var(--arsela-navy)' }}>
                        {d.dept}
                        {d.isTimingGap && <div style={{ fontSize: 10.5, color: 'var(--warning)', fontWeight: 600 }}>Timing gap, not underspend</div>}
                      </td>
                      <td style={{ padding: '10px 12px', textAlign: 'right' }} className="arsela-num">{fmtMYR(d.spent, { compact: true })}<div style={{ fontSize: 10.5, color: 'var(--arsela-text-muted)', fontWeight: 500 }}>of {fmtMYR(d.budgetToDateDept, { compact: true })} to date</div></td>
                      <td style={{ padding: '10px 12px', textAlign: 'right' }} className="arsela-num">{fmtMYR(d.actualPlusCommitted, { compact: true })}</td>
                      <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 700, color: d.forecastVariance > 0 ? 'var(--danger)' : 'var(--success)' }} className="arsela-num">{d.forecastVariance >= 0 ? '+' : '−'}{fmtMYR(Math.abs(d.forecastVariance), { compact: true })}</td>
                      <td style={{ padding: '10px 20px', fontSize: 11.5, color: 'var(--arsela-text-muted)' }}>{d.action}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </ArsCard>

          <ArsCard onClick={() => window.Router.go('/cashflow')} style={{ cursor: 'pointer' }} title="Click to open Cash Flow Planning">
            <ArsSectionHeader title="Cash flow position" subtitle={`${FY_PERIOD_LABEL} · ${activeScenario.n || 'Base case'}`}/>
            {cf && cf.hasData ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--arsela-text-muted)', fontWeight: 700, letterSpacing: 0.4, textTransform: 'uppercase' }}>Closing cash</div>
                  <div className="arsela-num" style={{ fontSize: 26, fontWeight: 700, color: 'var(--arsela-navy)', marginTop: 4 }}>{curLabel(cf.closingCash)}</div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--arsela-text-muted)', fontWeight: 600 }}>Runway</div>
                    <div className="arsela-num" style={{ fontSize: 16, fontWeight: 700, color: 'var(--success)' }}>{cf.runwayMonths || '—'} mo</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--arsela-text-muted)', fontWeight: 600 }}>Monthly burn</div>
                    <div className="arsela-num" style={{ fontSize: 16, fontWeight: 700, color: 'var(--arsela-navy)' }}>{curLabel(cf.monthlyBurn)}</div>
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, paddingTop: 10, borderTop: '1px solid var(--arsela-border)' }}>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--arsela-text-muted)', fontWeight: 600 }}>Min. projected balance</div>
                    <div className="arsela-num" style={{ fontSize: 14, fontWeight: 700, color: cf.minCash < 60 ? 'var(--danger)' : 'var(--arsela-navy)' }}>{curLabel(cf.minCash)}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--arsela-text-muted)', fontWeight: 600 }}>Solvency status</div>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: !solvent ? 'var(--danger)' : !withinRunwayThreshold ? 'var(--warning)' : 'var(--success)' }}>{!solvent ? 'At risk' : !withinRunwayThreshold ? 'Below threshold' : 'Solvent'}</div>
                  </div>
                </div>
                {activeScenario.n && (
                  <div style={{ fontSize: 12, color: 'var(--arsela-text-muted)', lineHeight: 1.45, paddingTop: 10, borderTop: '1px solid var(--arsela-border)' }}>{activeScenario.note}</div>
                )}
              </div>
            ) : <ArsEmpty icon={<IconChart size={20}/>} title="No cash flow data yet" body="Add budgets or CAPEX projects to see a cash flow projection here."/>}
          </ArsCard>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginBottom: 20 }}>
          <ArsCard onClick={() => window.Router.go('/cashflow')} style={{ cursor: 'pointer' }} title="Next 13 weeks, from the Cash Flow module's forecast series">
            <ArsSectionHeader title="Next 13-week cash view" subtitle="Payments/receivables due, from current forecast"/>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <div style={{ fontSize: 11, color: 'var(--arsela-text-muted)', fontWeight: 600 }}>Forecast inflow</div>
                <div className="arsela-num" style={{ fontSize: 16, fontWeight: 700, color: 'var(--success)' }}>{curLabel(next13WeekInflow)}</div>
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--arsela-text-muted)', fontWeight: 600 }}>Forecast outflow</div>
                <div className="arsela-num" style={{ fontSize: 16, fontWeight: 700, color: 'var(--danger)' }}>{curLabel(next13WeekOutflow)}</div>
              </div>
            </div>
          </ArsCard>
          <ArsCard>
            <ArsSectionHeader title="Solvency & funding" subtitle="Basis: minimum projected cash balance across the forecast"/>
            <div style={{ fontSize: 13, fontWeight: 700, color: !solvent ? 'var(--danger)' : !withinRunwayThreshold ? 'var(--warning)' : 'var(--success)' }}>
              {!solvent ? 'At risk — projected balance may go negative' : !withinRunwayThreshold ? 'Solvent, below comfort threshold' : 'Solvent — within comfort threshold'}
            </div>
            <div style={{ fontSize: 12, color: 'var(--arsela-text-muted)', marginTop: 6 }}>Lowest forecast balance {cf ? curLabel(cf.minCash) : '—'}{cf && CF_MONTHS && cf.minCashMonthIdx != null ? ` in ${CF_MONTHS[cf.minCashMonthIdx]}` : ''}.</div>
          </ArsCard>
          <ArsCard onClick={() => window.Router.go('/dataimports')} style={{ cursor: xeroMissing.length ? 'pointer' : 'default' }} title={xeroMissing.length ? 'Click to open Data Imports' : undefined}>
            <ArsSectionHeader title="Data limitations" subtitle="What this report does not yet cover"/>
            <div style={{ fontSize: 12, color: 'var(--arsela-text-muted)', lineHeight: 1.5 }}>
              {unreconciledBudgets.length} budget line(s) pending reconciliation to Xero{brTotals && <> · {bankUnreconciledCount} bank item(s) unreconciled per {latestBR.period}</>}. {unpostedExpenses.length} approved expense(s) not yet posted in Xero. Figures beyond {latestActualsThrough || 'the reconciled-through date'} are forecasts, not actuals.
              {xeroMissing.length > 0 && <> Not yet imported from Xero: {xeroMissing.map((t) => t.label).join(', ')} — sections above relying on these show a proxy or empty state until imported.</>}
            </div>
          </ArsCard>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <ArsCard onClick={() => window.Router.go('/capex')} style={{ cursor: 'pointer' }} title="Click to open CAPEX">
            <ArsSectionHeader title="CAPEX programme" subtitle={`${capexProjects.length} active projects`}/>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
              <div>
                <div style={{ fontSize: 11, color: 'var(--arsela-text-muted)', fontWeight: 600 }}>Approved</div>
                <div className="arsela-num" style={{ fontSize: 18, fontWeight: 700, color: 'var(--arsela-navy)' }}>{fmtMYR(capexApproved, { compact: true })}</div>
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--arsela-text-muted)', fontWeight: 600 }}>Committed</div>
                <div className="arsela-num" style={{ fontSize: 18, fontWeight: 700, color: 'var(--arsela-navy)' }}>{fmtMYR(capexCommitted, { compact: true })}</div>
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--arsela-text-muted)', fontWeight: 600 }}>Spent</div>
                <div className="arsela-num" style={{ fontSize: 18, fontWeight: 700, color: 'var(--arsela-navy)' }}>{fmtMYR(capexSpent, { compact: true })}</div>
              </div>
            </div>
          </ArsCard>

          <ArsCard onClick={() => window.Router.go('/approvals')} style={{ cursor: 'pointer' }} title="Click to open Approvals">
            <ArsSectionHeader title="Approvals requiring attention" subtitle={`${urgentApprovals.length} urgent of ${pendingApprovals.length} pending`}/>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {pendingApprovals.slice(0, 4).map((a) => (
                <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5 }}>
                  <span style={{ color: 'var(--arsela-navy)', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginRight: 10 }}>{a.urgent ? '⚠ ' : ''}{a.title}</span>
                  <span className="arsela-num" style={{ fontWeight: 700, flexShrink: 0 }}>{fmtMYR(a.amount, { compact: true })}</span>
                </div>
              ))}
              {pendingApprovals.length === 0 && <div style={{ fontSize: 12.5, color: 'var(--arsela-text-muted)' }}>No approvals pending.</div>}
            </div>
          </ArsCard>
        </div>

        {/* Management Accounts PDF preview modal (director ask,
            2026-09-24: "make sure I CAN VIEW MANAGEMENT ACCOUNT BEFORE
            DOWNLOAD") — renders the exact same 7-page PDF in an iframe
            so it can be reviewed before it ever touches disk; the
            footer's Download button is the only thing that actually
            calls doc.save(). */}
        <ArsModal
          open={!!mgmtPdfPreview}
          onClose={() => setMgmtPdfPreview(null)}
          title="Management Accounts — preview"
          subtitle={mgmtPdfPreview ? mgmtPdfPreview.fileName : ''}
          width={880}
          footer={
            <>
              <ArsButton variant="secondary" onClick={() => setMgmtPdfPreview(null)}>Close without downloading</ArsButton>
              <ArsButton icon={<IconExport size={15}/>} onClick={() => exportManagementAccountsPDF('download')}>Download PDF</ArsButton>
            </>
          }
        >
          {mgmtPdfPreview && (
            <iframe
              src={mgmtPdfPreview.url}
              title="Management Accounts PDF preview"
              style={{ width: '100%', height: '70vh', border: '1px solid var(--arsela-border)', borderRadius: 8 }}
            />
          )}
        </ArsModal>
      </div>
    );
  };

  const REPORT_TABS = ['Director\'s report','Variance analysis','Forecast','Cash-flow','Vendor spend','Custom'];
  const REPORTS_FY_LABEL = window.Store.fyLabel(window.Store.today());
  const REPORTS_PRIOR_FY_LABEL = window.Store.fyLabel(new Date(window.Store.today().getFullYear() - 1, window.Store.today().getMonth(), 1));
  const PERIODS = [
    `${window.Store.fyQuarterLabel(window.Store.today())} to date (Jul–` + window.Store.today().toLocaleDateString('en-AU', { month: 'short', year: 'numeric' }) + ')',
    'Prior quarter',
    `${REPORTS_PRIOR_FY_LABEL} (full year)`,
    `${REPORTS_FY_LABEL} (fcst)`,
  ];

  const ReportsScreen = () => {
    const [s, setS] = React.useState(window.Store.getState());
    React.useEffect(() => window.Store.subscribe(setS), []);
    const [activeTab, setActiveTab] = React.useState('Director\'s report');
    const [period, setPeriod] = React.useState(PERIODS[0]);
    const [showPeriodMenu, setShowPeriodMenu] = React.useState(false);
    const periodRef = React.useRef(null);

    // ---- Director's Report month picker (client ask, 2026-09-21):
    // "director report - should be able to select by month". Options
    // come from window.Store.xeroImportMonths() — every month that has
    // at least one Xero import across any of the 10 report types, plus
    // the current real month so the list is never empty. Defaults to
    // the newest (current) month, matching the report's prior always-
    // latest behaviour until a director actively picks a past month.
    const xeroMonths = window.Store.xeroImportMonths ? window.Store.xeroImportMonths() : [];
    const [reportMonthKey, setReportMonthKey] = React.useState(xeroMonths[0] ? xeroMonths[0].key : null);
    const [showMonthMenu, setShowMonthMenu] = React.useState(false);
    const monthRef = React.useRef(null);
    // If a new (newer) month becomes available — e.g. the director just
    // imported this month's Xero reports for the first time — track the
    // newest key so the picker's default keeps pace, but never override
    // a month the user has deliberately selected.
    const newestMonthKey = xeroMonths[0] ? xeroMonths[0].key : null;
    const reportMonthKeyRef = React.useRef(reportMonthKey);
    React.useEffect(() => {
      if (reportMonthKeyRef.current == null && newestMonthKey) setReportMonthKey(newestMonthKey);
    }, [newestMonthKey]);
    React.useEffect(() => { reportMonthKeyRef.current = reportMonthKey; }, [reportMonthKey]);
    const selectedMonthLabel = (xeroMonths.find((m) => m.key === reportMonthKey) || {}).label || 'Select month';

    React.useEffect(() => {
      const onDoc = (e) => {
        if (periodRef.current && !periodRef.current.contains(e.target)) setShowPeriodMenu(false);
        if (monthRef.current && !monthRef.current.contains(e.target)) setShowMonthMenu(false);
      };
      document.addEventListener('mousedown', onDoc);
      return () => document.removeEventListener('mousedown', onDoc);
    }, []);

    // Rolling 7-month window ending at the current fiscal month, in
    // fiscal-year order (Arsela's FY runs 1 Jul \u2013 30 Jun).
    const heatMonths = (() => {
      const all = ['Jul','Aug','Sep','Oct','Nov','Dec','Jan','Feb','Mar','Apr','May','Jun'];
      const idx = all.indexOf(window.Store.today().toLocaleDateString('en-AU', { month: 'short' }));
      const end = idx === -1 ? all.length - 1 : idx;
      const start = Math.max(0, end - 6);
      return all.slice(start, end + 1);
    })();
    // Department rollup — no month-by-month history exists in the data
    // model yet, so the heat-map shows a flat row (current live
    // utilisation % repeated across the window) rather than a fabricated
    // trend; the "Variance vs Plan" list uses the live totals directly.
    const deptStats = (() => {
      const byDept = {};
      (s.budgets || []).forEach((b) => {
        if (!byDept[b.dept]) byDept[b.dept] = { dept: b.dept, allocated: 0, spent: 0 };
        byDept[b.dept].allocated += (b.allocated || 0);
        byDept[b.dept].spent += (b.reconciled ? (b.spent || 0) : 0);
      });
      return Object.values(byDept)
        .map((d) => ({ ...d, pct: d.allocated ? Math.round((d.spent / d.allocated) * 100) : 0, variance: d.spent - d.allocated }))
        .sort((a, b) => Math.abs(b.variance) - Math.abs(a.variance));
    })();

    const heatData = deptStats.map((d) => [d.dept, heatMonths.map(() => d.pct)]);

    const varianceRows = deptStats.map((d) => [d.dept, d.allocated, d.spent]);

    const insights = (() => {
      if (deptStats.length === 0) return [];
      const overBudget = deptStats.filter((d) => d.pct >= 100).sort((a, b) => b.pct - a.pct);
      const underBudget = deptStats.filter((d) => d.pct < 100).sort((a, b) => a.pct - b.pct);
      const list = [];
      overBudget.slice(0, 2).forEach((d) => list.push({
        tone: d.pct >= 110 ? 'danger' : 'warning',
        h: `${d.dept} trending ${d.pct}% of plan`,
        b: `${fmtMYR(Math.abs(d.variance), { compact: true })} over allocation — review for top-up or reallocation.`,
        route: '/budgets',
      }));
      underBudget.slice(0, 2).forEach((d) => list.push({
        tone: d.pct <= 50 ? 'success' : 'blue',
        h: `${d.dept} at ${d.pct}% of plan`,
        b: `${fmtMYR(Math.abs(d.variance), { compact: true })} of headroom remaining this year.`,
        route: '/budgets',
      }));
      return list.slice(0, 4);
    })();

    const onVarianceClick = (label, planned, actual) => {
      const variance = actual - planned;
      const pct = planned ? ((variance/planned)*100).toFixed(1) : '0.0';
      window.Store.toast(`${label}: ${fmtMYR(actual, {compact:true})} actual vs ${fmtMYR(planned, {compact:true})} planned (${variance > 0 ? '+' : ''}${pct}%)`, variance > 0 ? 'warning' : 'success');
    };

    const onHeatCellClick = (dept, month, v) => {
      window.Store.toast(`${dept} · ${month}: ${v}% of plan spent`, v >= 100 ? 'danger' : v >= 90 ? 'warning' : 'info');
    };

    return (
      <AppFrame
        active="Reports"
        title="Reports & Analytics"
        breadcrumb={['Arsela Resources','Analyse','Reports']}
        topActions={
          activeTab === 'Director\'s report' ? (
            // ---- Month picker (client ask, 2026-09-21): "director
            // report - should be able to select by month" — lets a
            // director view the report for any month that has Xero
            // data imported, not just the latest one. Distinct from
            // the quarter/FY PERIODS picker used by the other tabs
            // (this one is grained to actual Xero-import months).
            <div style={{ display: 'flex', gap: 8, position: 'relative' }} ref={monthRef}>
              <ArsButton variant="secondary" size="md" icon={<IconCalendar size={15}/>} onClick={() => setShowMonthMenu(v => !v)}>{selectedMonthLabel}</ArsButton>
              {showMonthMenu && (
                <div style={{
                  position: 'absolute', top: 42, right: 0, background: '#fff',
                  border: '1px solid var(--arsela-border)', borderRadius: 10, boxShadow: 'var(--arsela-shadow-card)',
                  zIndex: 20, minWidth: 200, maxHeight: 320, overflowY: 'auto', padding: 6,
                }}>
                  {xeroMonths.length === 0 && (
                    <div style={{ padding: '8px 10px', fontSize: 12.5, color: 'var(--arsela-text-muted)' }}>No months available yet</div>
                  )}
                  {xeroMonths.map((m) => (
                    <div key={m.key} onClick={() => { setReportMonthKey(m.key); setShowMonthMenu(false); }} style={{
                      padding: '8px 10px', fontSize: 13, borderRadius: 6, cursor: 'pointer',
                      color: m.key === reportMonthKey ? 'var(--arsela-blue)' : 'var(--arsela-navy)',
                      fontWeight: m.key === reportMonthKey ? 700 : 500,
                      background: m.key === reportMonthKey ? 'var(--arsela-blue-50)' : 'transparent',
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8,
                    }}>
                      {m.label}
                      {m.key === newestMonthKey && <span style={{ fontSize: 10, color: 'var(--arsela-text-muted)', fontWeight: 500 }}>Latest</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', gap: 8, position: 'relative' }} ref={periodRef}>
              <ArsButton variant="secondary" size="md" icon={<IconCalendar size={15}/>} onClick={() => setShowPeriodMenu(v => !v)}>{period}</ArsButton>
              {showPeriodMenu && (
                <div style={{
                  position: 'absolute', top: 42, left: 0, background: '#fff',
                  border: '1px solid var(--arsela-border)', borderRadius: 10, boxShadow: 'var(--arsela-shadow-card)',
                  zIndex: 20, minWidth: 190, padding: 6,
                }}>
                  {PERIODS.map(p => (
                    <div key={p} onClick={() => { setPeriod(p); setShowPeriodMenu(false); }} style={{
                      padding: '8px 10px', fontSize: 13, borderRadius: 6, cursor: 'pointer',
                      color: p === period ? 'var(--arsela-blue)' : 'var(--arsela-navy)',
                      fontWeight: p === period ? 700 : 500,
                      background: p === period ? 'var(--arsela-blue-50)' : 'transparent',
                    }}>{p}</div>
                  ))}
                </div>
              )}
              <ArsButton variant="secondary" size="md" icon={<IconExport size={15}/>} onClick={() => window.Store.toast('Exporting report as PDF…', 'info')}>Export PDF</ArsButton>
              <ArsButton size="md" icon={<IconPlus size={15}/>} onClick={() => window.Store.toast('New custom report builder — coming soon', 'info')}>New report</ArsButton>
            </div>
          )
        }
      >
        {/* Tab strip */}
        <div style={{ display: 'flex', gap: 4, borderBottom: '1px solid var(--arsela-border)', marginBottom: 20 }}>
          {REPORT_TABS.map((t) => (
            <div key={t} onClick={() => setActiveTab(t)} style={{
              padding: '10px 16px', fontSize: 13.5, fontWeight: 600,
              color: t === activeTab ? 'var(--arsela-navy)' : 'var(--arsela-text-muted)',
              borderBottom: t === activeTab ? '2px solid var(--arsela-blue)' : '2px solid transparent',
              marginBottom: -1, cursor: 'pointer',
            }}>{t}</div>
          ))}
        </div>

        {activeTab === 'Director\'s report' ? (
          <DirectorsReportScreen s={s} monthKey={reportMonthKey}/>
        ) : activeTab !== 'Variance analysis' ? (
          <ArsCard>
            <ArsEmpty
              icon={<IconChart size={22}/>}
              title={`${activeTab} report`}
              body={`The ${activeTab.toLowerCase()} report view is being built. Switch back to Variance analysis for the fully wired reporting view.`}
              action={<ArsButton size="sm" onClick={() => setActiveTab('Variance analysis')}>Back to Variance analysis</ArsButton>}
            />
          </ArsCard>
        ) : (
          <>
            {/* Row 1: Trend + Variance list */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: 16, marginBottom: 20 }}>
              <ArsCard>
                <ArsSectionHeader
                  title="Actual vs Forecast · Group"
                  subtitle="Rolling 7-month spend trend"
                  action={
                    <div style={{ display: 'flex', gap: 20, fontSize: 12, color: 'var(--arsela-text-muted)' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 16, height: 2, background: '#1343CB' }}/> Actual</span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 16, height: 2, background: '#00A896' }}/> Forecast (Jan)</span>
                    </div>
                  }
                />
                <TrendChart budgets={s.budgets}/>
              </ArsCard>

              <ArsCard>
                <ArsSectionHeader title="Variance vs Plan" subtitle="Departments · YTD · click for detail"/>
                {varianceRows.length === 0 ? (
                  <ArsEmpty icon={<IconChart size={20}/>} title="No budgets yet" body="Variance vs plan will appear once budgets are added." action={<ArsButton size="sm" icon={<IconPlus size={14}/>} onClick={() => window.Router.go('/budgets/new')}>New Budget</ArsButton>}/>
                ) : (
                <div>
                  {varianceRows.map(([l,p,a])=>
                    <VarianceBar key={l} label={l} planned={p} actual={a} onClick={() => onVarianceClick(l, p, a)}/>
                  )}
                </div>
                )}
              </ArsCard>
            </div>

            {/* Row 2: Heatmap + summary blocks */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: 16 }}>
              <ArsCard>
                <ArsSectionHeader
                  title="Utilisation heat-map"
                  subtitle="Monthly % of plan spent · red = over-budget · click a cell for detail"
                />
                {heatData.length === 0 ? (
                  <ArsEmpty icon={<IconChart size={20}/>} title="No budgets yet" body="The utilisation heat-map will populate once budgets are added." action={<ArsButton size="sm" icon={<IconPlus size={14}/>} onClick={() => window.Router.go('/budgets/new')}>New Budget</ArsButton>}/>
                ) : (
                <>
                <div className="coplan-scrollx">
                <div className="coplan-grid-fixed" style={{ display: 'grid', gridTemplateColumns: '170px repeat(7, 1fr)', gap: 4, alignItems: 'center', minWidth: 560 }}>
                  <div/>
                  {heatMonths.map(m=>(<div key={m} style={{ fontSize: 11, fontWeight: 700, color: 'var(--arsela-text-muted)', textAlign: 'center', letterSpacing: 0.5 }}>{m.toUpperCase()}</div>))}
                  {heatData.map(([label, vals])=>(
                    <React.Fragment key={label}>
                      <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--arsela-navy)' }}>{label}</div>
                      {vals.map((v,i)=><HeatmapCell key={i} v={v} onClick={() => onHeatCellClick(label, heatMonths[i], v)}/>)}
                    </React.Fragment>
                  ))}
                </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 16, fontSize: 11, color: 'var(--arsela-text-muted)' }}>
                  <span style={{ fontWeight: 700, letterSpacing: 0.5 }}>SCALE</span>
                  {[['<50%','#EEF1F6'],['50–74%','#B9CBFF'],['75–89%','#5B9EFF'],['90–99%','#F59E0B'],['≥100%','#EF4444']].map(([l,c])=>(
                    <span key={l} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <span style={{ width: 12, height: 12, background: c, borderRadius: 2 }}/> {l}
                    </span>
                  ))}
                </div>
                </>
                )}
              </ArsCard>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <ArsCard>
                  <ArsSectionHeader title="Key insights"/>
                  {insights.length === 0 ? (
                    <ArsEmpty icon={<IconInfo size={20}/>} title="No insights yet" body="Automated insights appear once budgets have plan and actual figures to compare." action={<ArsButton size="sm" icon={<IconPlus size={14}/>} onClick={() => window.Router.go('/budgets/new')}>New Budget</ArsButton>}/>
                  ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {insights.map((n,i)=>(
                      <div key={i} onClick={() => window.Router.go(n.route)} style={{
                        padding: 12, borderRadius: 8, cursor: 'pointer',
                        background: n.tone==='danger'?'var(--arsela-danger-50)':n.tone==='warning'?'var(--arsela-warning-50)':n.tone==='success'?'var(--arsela-success-50)':'var(--arsela-blue-50)',
                        borderLeft: '3px solid ' + (n.tone==='danger'?'var(--arsela-danger)':n.tone==='warning'?'var(--arsela-warning)':n.tone==='success'?'var(--arsela-success)':'var(--arsela-blue)'),
                      }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--arsela-navy)' }}>{n.h}</div>
                        <div style={{ fontSize: 12, color: 'var(--arsela-text-muted)', marginTop: 3, lineHeight: 1.45 }}>{n.b}</div>
                      </div>
                    ))}
                  </div>
                  )}
                </ArsCard>
              </div>
            </div>
          </>
        )}
      </AppFrame>
    );
  };

  Object.assign(window, { ReportsScreen, VarianceBar, TrendChart, HeatmapCell, MonthlyTrendSection });
})();
