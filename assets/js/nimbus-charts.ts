// Interactive figures for the Nimbus post, copied from the HybridInference blog
// (github.com/HybridInference/blog, src/scripts/nimbus-charts.ts). Built with js.Build
// and loaded by layouts/_default/single.html only on pages with a Nimbus chart.

type PolicyKey = 'local' | 'remote' | 'lazy' | 'eager' | 'nimbus';
type ModeKey = 'h100' | 'spark';

interface PolicyPoint {
  name: string;
  cost: number;
  dollar: string;
  ttft: string;
  tpot: string;
  total: number;
  color: string;
}

interface ModeData {
  sub: string;
  kpis: [string, string][];
  costArc: {
    start: [number, number];
    ctrl: [number, number];
    end: [number, number];
    label: string;
  };
  points: Record<PolicyKey, PolicyPoint>;
}

const PARETO_DATA: Record<ModeKey, ModeData> = {
  h100: {
    sub: '1× H100 · SGLang · Qwen3.6-35B-A3B',
    kpis: [
      ['87.3%', 'cheaper than All-Remote'],
      ['55.3%', 'cheaper than the best baseline'],
      ['0.23%', 'SLO violations (vs. 50.3% All-Local)'],
    ],
    costArc: {
      start: [216, 224],
      ctrl: [168, 172],
      end: [144, 254],
      label: '−55% cost vs. Eager',
    },
    points: {
      local: { name: 'All-Local', cost: 0.0, dollar: '$0.00', ttft: '42.65%', tpot: '7.68%', total: 50.32, color: '#71717a' },
      remote: { name: 'All-Remote', cost: 100.0, dollar: '$8.49', ttft: '0.00%', tpot: '0.10%', total: 0.10, color: '#71717a' },
      lazy: { name: 'Lazy', cost: 29.9, dollar: '$2.54', ttft: '0.41%', tpot: '16.97%', total: 17.38, color: '#c27803' },
      eager: { name: 'Eager', cost: 28.5, dollar: '$2.42', ttft: '0.04%', tpot: '1.23%', total: 1.27, color: '#2463c9' },
      nimbus: { name: 'Nimbus', cost: 12.7, dollar: '$1.08', ttft: '0.14%', tpot: '0.10%', total: 0.23, color: '#a51c30' },
    },
  },
  spark: {
    sub: '1× DGX Spark · llama.cpp · GPT-OSS-20B',
    kpis: [
      ['86.2%', 'cheaper than All-Remote'],
      ['30.7%', 'cheaper than the best baseline'],
      ['0.00%', 'SLO violations (vs. 63.0% All-Local)'],
    ],
    costArc: {
      start: [287.5, 164.5],
      ctrl: [235, 230],
      end: [153.5, 266],
      label: '−67% cost vs. Eager',
    },
    points: {
      local: { name: 'All-Local', cost: 0.0, dollar: '$0.00', ttft: '55.73%', tpot: '7.29%', total: 63.02, color: '#71717a' },
      remote: { name: 'All-Remote', cost: 100.0, dollar: '$0.50', ttft: '0.00%', tpot: '0.00%', total: 0.00, color: '#71717a' },
      lazy: { name: 'Lazy', cost: 19.9, dollar: '$0.10', ttft: '8.33%', tpot: '5.56%', total: 13.89, color: '#c27803' },
      eager: { name: 'Eager', cost: 41.6, dollar: '$0.21', ttft: '2.69%', tpot: '4.08%', total: 6.77, color: '#2463c9' },
      nimbus: { name: 'Nimbus', cost: 13.8, dollar: '$0.07', ttft: '0.00%', tpot: '0.00%', total: 0.00, color: '#a51c30' },
    },
  },
};

function mountPareto(root: HTMLElement): void {
  root.classList.add('nf-card');
  root.innerHTML = `
    <div class="nf-head">
      <div>
        <h3>Cost vs. SLO violations while serving agentic coding</h3>
        <p class="sub" data-el="sub"></p>
      </div>
      <div class="nf-tabs" role="tablist" aria-label="Deployment hardware">
        <button type="button" role="tab" class="nf-tab active" data-target="h100" aria-selected="true">H100</button>
        <button type="button" role="tab" class="nf-tab" data-target="spark" aria-selected="false">DGX Spark</button>
      </div>
    </div>
    <div class="nf-stage">
      <div class="nf-scroll"><svg class="nf-svg" viewBox="0 0 680 330" role="img" aria-label="Interactive Pareto frontier comparing Nimbus against All-Local, Lazy, Eager, and All-Remote on remote cost versus SLO violation rate.">
        <defs>
          <radialGradient id="nf1-ideal-grad" cx="0%" cy="100%" r="80%">
            <stop offset="0%" stop-color="#a51c30" stop-opacity="0.14" />
            <stop offset="55%" stop-color="#0f8a5f" stop-opacity="0.06" />
            <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
          </radialGradient>
          <marker id="nf1-arr-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0,1 L9,5 L0,9 z" fill="#2463c9" />
          </marker>
        </defs>
        <rect x="66" y="24" width="580" height="250" rx="8" fill="#fcfcfa" stroke="#ecece9" stroke-width="1" />
        <rect x="66" y="134" width="230" height="140" rx="6" fill="url(#nf1-ideal-grad)" />
        <g class="nf-grid">
          <line x1="66" y1="274" x2="646" y2="274" />
          <line x1="66" y1="236.8" x2="646" y2="236.8" />
          <line x1="66" y1="173.8" x2="646" y2="173.8" />
          <line x1="66" y1="98.0" x2="646" y2="98.0" />
          <line x1="66" y1="33.1" x2="646" y2="33.1" />
          <line x1="66" y1="24" x2="66" y2="274" />
          <line x1="204.1" y1="24" x2="204.1" y2="274" />
          <line x1="342.2" y1="24" x2="342.2" y2="274" />
          <line x1="480.3" y1="24" x2="480.3" y2="274" />
          <line x1="618.4" y1="24" x2="618.4" y2="274" />
        </g>
        <g class="nf-ticks" text-anchor="end">
          <text x="58" y="278">0%</text>
          <text x="58" y="240.8">1%</text>
          <text x="58" y="177.8">5%</text>
          <text x="58" y="102">20%</text>
          <text x="58" y="37.1">60%</text>
        </g>
        <g class="nf-ticks" text-anchor="middle">
          <text x="66" y="294">0%</text>
          <text x="204.1" y="294">25%</text>
          <text x="342.2" y="294">50%</text>
          <text x="480.3" y="294">75%</text>
          <text x="618.4" y="294">100%</text>
        </g>
        <text x="356" y="319" text-anchor="middle" class="nf-axis-lbl">Remote cost (% of All-Remote)</text>
        <text x="19" y="149" text-anchor="middle" transform="rotate(-90 19 149)" class="nf-axis-lbl">SLO violation rate (log scale)</text>
        <g transform="translate(462, 36)">
          <rect x="0" y="0" width="170" height="24" rx="12" fill="#ffffff" stroke="#e8c2c8" />
          <text x="85" y="15.5" text-anchor="middle" fill="#a51c30" font-size="10.5" font-weight="600">↙ Better (cheaper &amp; on-time)</text>
        </g>
        <path data-el="frontier" class="nf-frontier" d="" fill="none" stroke="#a51c30" stroke-width="1.8" stroke-dasharray="6 5" opacity="0.52" />
        <path data-el="cost-arc" d="" fill="none" stroke="#2463c9" stroke-width="1.6" stroke-dasharray="3.5 3.5" marker-end="url(#nf1-arr-blue)" />
        <g data-el="cost-badge" class="nf-badge">
          <rect x="-60" y="-11" width="120" height="22" rx="11" fill="#eaf1fc" stroke="#b9d0f5" />
          <text data-el="cost-txt" x="0" y="3.5" text-anchor="middle" fill="#2463c9" font-size="10.5" font-weight="700"></text>
        </g>
        <g class="nf-pts" data-el="pts">
          <g class="nf-pt" data-policy="local" tabindex="0" role="button" aria-label="All-Local policy">
            <circle r="16" fill="transparent" />
            <circle class="nf-dot" r="6.5" fill="#71717a" stroke="#ffffff" stroke-width="2" />
            <text class="nf-lbl" dx="12" dy="4" fill="#3f3f46">All-Local</text>
          </g>
          <g class="nf-pt" data-policy="remote" tabindex="0" role="button" aria-label="All-Remote policy">
            <circle r="16" fill="transparent" />
            <rect class="nf-dot" x="-5.5" y="-5.5" width="11" height="11" rx="2.5" fill="#71717a" stroke="#ffffff" stroke-width="2" />
            <text class="nf-lbl" dx="-10" dy="-12" text-anchor="end" fill="#3f3f46">All-Remote</text>
          </g>
          <g class="nf-pt" data-policy="lazy" tabindex="0" role="button" aria-label="Lazy policy">
            <circle r="16" fill="transparent" />
            <circle class="nf-dot" r="7" fill="#c27803" stroke="#ffffff" stroke-width="2" />
            <text class="nf-lbl" dx="12" dy="4" fill="#9a5f02">Lazy</text>
          </g>
          <g class="nf-pt" data-policy="eager" tabindex="0" role="button" aria-label="Eager policy">
            <circle r="16" fill="transparent" />
            <circle class="nf-dot" r="7" fill="#2463c9" stroke="#ffffff" stroke-width="2" />
            <text class="nf-lbl" dx="12" dy="4" fill="#1e52a8">Eager</text>
          </g>
          <g class="nf-pt nf-pt-hero" data-policy="nimbus" tabindex="0" role="button" aria-label="Nimbus policy">
            <circle r="22" fill="transparent" />
            <circle class="nf-pulse nf-pulse-1" r="10" fill="none" stroke="#a51c30" stroke-width="1.8" />
            <circle class="nf-pulse nf-pulse-2" r="10" fill="none" stroke="#a51c30" stroke-width="1.2" />
            <circle class="nf-dot" r="9" fill="#a51c30" stroke="#ffffff" stroke-width="2.5" />
            <text class="nf-lbl nf-lbl-hero" dx="-14" dy="-6" text-anchor="end" fill="#a51c30">Nimbus</text>
          </g>
        </g>
      </svg></div>
      <div class="tooltip nf-tip" data-el="tip" role="status" aria-live="polite"></div>
    </div>
    <div class="nf-kpis">
      <div class="nf-kpi"><b data-kpi-val="0"></b><span data-kpi-lbl="0"></span></div>
      <div class="nf-kpi"><b data-kpi-val="1"></b><span data-kpi-lbl="1"></span></div>
      <div class="nf-kpi"><b data-kpi-val="2"></b><span data-kpi-lbl="2"></span></div>
    </div>
  `;

  const X0 = 66, X1 = 646, Y0 = 24, Y1 = 274, XMAX = 105, YMAX = 70, K = 1.2;
  const sx = (c: number) => X0 + (c / XMAX) * (X1 - X0);
  const sy = (v: number) => Y1 - (Math.log(1 + v / K) / Math.log(1 + YMAX / K)) * (Y1 - Y0);

  const svg = root.querySelector<SVGSVGElement>('.nf-svg')!;
  const ptsGroup = root.querySelector<SVGGElement>('[data-el="pts"]')!;
  const tip = root.querySelector<HTMLDivElement>('[data-el="tip"]')!;
  const frontier = root.querySelector<SVGPathElement>('[data-el="frontier"]')!;
  const costArc = root.querySelector<SVGPathElement>('[data-el="cost-arc"]')!;
  const costBadge = root.querySelector<SVGGElement>('[data-el="cost-badge"]')!;
  const costTxt = root.querySelector<SVGTextElement>('[data-el="cost-txt"]')!;
  const subEl = root.querySelector<HTMLParagraphElement>('[data-el="sub"]')!;

  let current: ModeKey = 'h100';

  function render(mode: ModeKey): void {
    current = mode;
    root.dataset.mode = mode;
    const d = PARETO_DATA[mode];
    subEl.textContent = d.sub;

    d.kpis.forEach(([v, l], i) => {
      root.querySelector(`[data-kpi-val="${i}"]`)!.textContent = v;
      root.querySelector(`[data-kpi-lbl="${i}"]`)!.textContent = l;
    });

    const pos = {} as Record<PolicyKey, [number, number]>;
    (Object.entries(d.points) as [PolicyKey, PolicyPoint][]).forEach(([key, p]) => {
      const x = sx(p.cost);
      const y = sy(p.total);
      pos[key] = [x, y];
      const g = root.querySelector<SVGGElement>(`.nf-pt[data-policy="${key}"]`);
      if (g) g.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    });

    const [lx, ly] = pos.local;
    const [nx, ny] = pos.nimbus;
    const [rx, ry] = pos.remote;
    frontier.setAttribute(
      'd',
      `M ${lx.toFixed(1)} ${ly.toFixed(1)} Q ${(lx + 18).toFixed(1)} ${ny.toFixed(1)} ${nx.toFixed(1)} ${ny.toFixed(1)} L ${rx.toFixed(1)} ${ry.toFixed(1)}`,
    );

    const { start, ctrl, end, label } = d.costArc;
    costArc.setAttribute(
      'd',
      `M ${start[0]} ${start[1]} Q ${ctrl[0]} ${ctrl[1]} ${end[0]} ${end[1]}`,
    );
    const midX = 0.25 * start[0] + 0.5 * ctrl[0] + 0.25 * end[0];
    const midY = 0.25 * start[1] + 0.5 * ctrl[1] + 0.25 * end[1];
    costBadge.style.transform = `translate(${midX.toFixed(1)}px, ${midY.toFixed(1)}px)`;
    costTxt.textContent = label;

    root.querySelectorAll<HTMLButtonElement>('.nf-tab').forEach((btn) => {
      const active = btn.dataset.target === mode;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
  }

  function showTip(key: PolicyKey, el: Element): void {
    const p = PARETO_DATA[current].points[key];
    ptsGroup.classList.add('is-hovering');
    root.querySelectorAll('.nf-pt').forEach((n) => n.classList.toggle('is-active', n === el));
    const x = sx(p.cost);
    const y = sy(p.total);
    const rect = svg.getBoundingClientRect();
    const stage = tip.parentElement!.getBoundingClientRect();
    const px = rect.left - stage.left + (x / 680) * rect.width;
    const py = (y / 330) * rect.height;
    tip.innerHTML =
      `<div style="display:flex;align-items:center;gap:6px;margin-bottom:4px">` +
      `<span style="width:8px;height:8px;border-radius:50%;background:${p.color};display:inline-block"></span>` +
      `<b>${p.name}</b></div>` +
      `<div class="nf-trow"><span>Remote cost</span><span>${p.cost.toFixed(1)}% (${p.dollar})</span></div>` +
      `<div class="nf-trow"><span>Total SLO misses</span><span>${p.total.toFixed(2)}%</span></div>` +
      `<div class="nf-trow"><span>TTFT / TPOT</span><span>${p.ttft} / ${p.tpot}</span></div>`;
    tip.style.left = `${Math.max(105, Math.min(stage.width - 105, px))}px`;
    tip.style.top = `${Math.max(76, py)}px`;
    tip.style.opacity = '1';
  }

  function hideTip(): void {
    tip.style.opacity = '0';
    ptsGroup.classList.remove('is-hovering');
    root.querySelectorAll('.nf-pt').forEach((n) => n.classList.remove('is-active'));
  }

  root.querySelectorAll<HTMLButtonElement>('.nf-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      hideTip();
      render(btn.dataset.target as ModeKey);
    });
  });

  root.querySelectorAll<SVGGElement>('.nf-pt').forEach((g) => {
    const key = g.dataset.policy as PolicyKey;
    g.addEventListener('mouseenter', () => showTip(key, g));
    g.addEventListener('focus', () => showTip(key, g));
    g.addEventListener('mouseleave', hideTip);
    g.addEventListener('blur', hideTip);
  });

  render('h100');
}

/* =========================================================================
 * Scatter plots (Figures 3 and 7)
 *
 * The dots are the requests behind the paper's figures, from its H100 runs
 * against the live provider. nimbus-points.json holds each group as a flat
 * [x, y, x, y, ...] list to three significant digits, with dots that would land
 * on the same spot kept once. It loads only when one of these figures is on the
 * page.
 * ========================================================================= */
const loadPoints = () => import('../data/nimbus-points.json').then((m) => m.default);

/** The paper's y axis, as a share of the axis: linear from 0 to `linear`, then logarithmic to `max`. */
function symlog(linear: number, max: number): (v: number) => number {
  const at = (v: number) =>
    v <= linear ? v / linear / Math.LN10 : 1 / Math.LN10 + Math.log10(v / linear);
  return (v) => at(v) / at(max);
}

/** One group of dots, split over a few paths so that crowded spots build up color. */
function dotLayer(
  points: number[],
  x: (v: number) => number,
  y: (v: number) => number,
  look: { color: string; size: number; opacity: number; background?: boolean },
): string {
  const LAYERS = 4;
  const paths = Array.from({ length: LAYERS }, () => '');
  for (let i = 0; i < points.length; i += 2) {
    paths[(i / 2) % LAYERS] += `M${x(points[i]).toFixed(1)} ${y(points[i + 1]).toFixed(1)}h.01`;
  }
  return `<g${look.background ? ' class="nf-pause-dot-bg"' : ''} fill="none" stroke="${look.color}" stroke-width="${look.size}" stroke-linecap="round">` +
    paths.map((d) => `<path d="${d}" stroke-opacity="${look.opacity}" />`).join('') +
    '</g>';
}

/* =========================================================================
 * Figure 3: Decode Pauses Under Lazy vs. Nimbus
 * ========================================================================= */
function mountPauses(root: HTMLElement): void {
  root.classList.add('nf-card');

  const W = 310, H = 228;
  const X0 = 46, X1 = 296, Y0 = 16, Y1 = 190;
  const XMIN = 10, XMAX = 15000, YMAX = 700;
  const TPOT_SLO_S = 0.05;
  const yShare = symlog(0.1, YMAX);
  const logX = (tok: number) => X0 + (Math.log10(tok / XMIN) / Math.log10(XMAX / XMIN)) * (X1 - X0);
  // 0 sits a little above the panel's edge, so its row of dots shows whole.
  const logY = (sec: number) => Y1 - 5 - yShare(sec) * (Y1 - 5 - Y0);

  function buildPanelSvg(kind: 'lazy' | 'nimbus'): string {
    // The pause that alone uses up a response's TPOT budget: the SLO for each token after its first
    const sloEnd = YMAX / TPOT_SLO_S + 1;
    const sloPts: [number, number][] = [];
    for (let i = 0; i <= 24; i++) {
      const tok = XMIN * Math.pow(sloEnd / XMIN, i / 24);
      sloPts.push([logX(tok), logY(TPOT_SLO_S * (tok - 1))]);
    }
    const sloPath = sloPts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
    const dangerPoly = `${sloPath} L${X0},${Y0} Z`;

    const yTicks: [number, string][] = [
      [0, '0'],
      [0.1, '0.1'],
      [1, '1'],
      [10, '10'],
      [100, '100'],
    ];
    const xTicks: [number, string][] = [
      [10, '10'],
      [100, '100'],
      [1000, '1K'],
      [10000, '10K'],
    ];

    const yLines = yTicks
      .map(([v, lbl]) => {
        const y = logY(v).toFixed(1);
        return `<line x1="${X0}" y1="${y}" x2="${X1}" y2="${y}" stroke="#ecece9" />` +
          `<text x="${X0 - 6}" y="${(Number(y) + 3.5).toFixed(1)}" text-anchor="end" class="nf-ticks-sm">${lbl}</text>`;
      })
      .join('');

    const xLines = xTicks
      .map(([v, lbl]) => {
        const x = logX(v).toFixed(1);
        return `<line x1="${x}" y1="${Y0}" x2="${x}" y2="${Y1}" stroke="#ecece9" />` +
          `<text x="${x}" y="${Y1 + 14}" text-anchor="middle" class="nf-ticks-sm">${lbl}</text>`;
      })
      .join('');

    return `
      <svg class="nf-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${kind === 'lazy' ? 'Lazy decode pauses: 62.5% of cold-prefill overlaps miss the TPOT SLO' : 'Nimbus decode pauses: 0.6% of cold-prefill overlaps miss the TPOT SLO'}">
        <rect x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}" rx="5" fill="#ffffff" stroke="#e4e4e7" />
        <path d="${dangerPoly}" fill="#a51c30" fill-opacity="0.07" />
        <g font-family="var(--sans)" font-size="10" fill="#6b6b76">${yLines}${xLines}</g>
        <g data-el="dots"></g>
        <path d="${sloPath}" fill="none" stroke="#18181b" stroke-width="1.6" stroke-dasharray="4 3.5" />
        <text x="${X0 + 8}" y="${Y0 + 14}" fill="#a51c30" font-size="9.5" font-weight="700">Breaks 50 ms/tok SLO</text>
        <text x="${(X0 + X1) / 2}" y="${H - 4}" text-anchor="middle" font-family="var(--sans)" font-size="10.5" font-weight="600" fill="#3f3f46">Output length (tokens)</text>
        <text x="12" y="${(Y0 + Y1) / 2}" text-anchor="middle" transform="rotate(-90 12 ${(Y0 + Y1) / 2})" font-family="var(--sans)" font-size="10.5" font-weight="600" fill="#3f3f46">Time paused (s)</text>
      </svg>
    `;
  }

  root.innerHTML = `
    <div class="nf-head">
      <div>
        <h3>How cold prefills freeze active responses</h3>
        <p class="sub">Total pause time per local response vs. output length. Above the dashed line, pauses alone use up the 50&nbsp;ms/token budget.</p>
      </div>
      <div class="nf-tabs" role="tablist" aria-label="Filter requests">
        <button type="button" role="tab" class="nf-tab active" data-filter="all" aria-selected="true">All local</button>
        <button type="button" role="tab" class="nf-tab" data-filter="cold" aria-selected="false">Cold overlaps only</button>
      </div>
    </div>
    <div class="nf-pause-grid">
      <div class="nf-pause-panel" data-panel="lazy">
        <div class="nf-pause-top">
          <span class="nf-pause-name"><span class="nf-swatch" style="background:var(--amber)"></span>Lazy</span>
          <span class="nf-pause-pill bad">62.5% missed TPOT</span>
        </div>
        ${buildPanelSvg('lazy')}
      </div>
      <div class="nf-pause-panel" data-panel="nimbus">
        <div class="nf-pause-top">
          <span class="nf-pause-name"><span class="nf-swatch" style="background:var(--crimson)"></span>Nimbus</span>
          <span class="nf-pause-pill good">0.6% missed TPOT</span>
        </div>
        ${buildPanelSvg('nimbus')}
      </div>
    </div>
    <div class="nf-pause-legend">
      <span><i class="nf-swatch" style="background:#c93b4b"></i>Missed SLO (cold)</span>
      <span><i class="nf-swatch" style="background:#2463c9"></i>Met SLO (cold)</span>
      <span><i class="nf-swatch" style="background:#b4b4bc"></i>No cold overlap</span>
      <span><i class="nf-swatch-dash"></i>50 ms/tok SLO</span>
    </div>
  `;

  void loadPoints().then(({ pauses }) => {
    for (const kind of ['lazy', 'nimbus'] as const) {
      const { clear, met, missed } = pauses[kind];
      root.querySelector(`[data-panel="${kind}"] [data-el="dots"]`)!.innerHTML =
        dotLayer(clear, logX, logY, { color: '#a1a1aa', size: 3.4, opacity: 0.5, background: true }) +
        dotLayer(met, logX, logY, { color: '#2463c9', size: 3.6, opacity: 0.6 }) +
        dotLayer(missed, logX, logY, { color: '#c93b4b', size: 4.6, opacity: 0.9 });
    }
  });

  root.querySelectorAll<HTMLButtonElement>('.nf-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      const onlyCold = btn.dataset.filter === 'cold';
      root.querySelectorAll<HTMLButtonElement>('.nf-tab').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      root.querySelectorAll<HTMLElement>('.nf-pause-panel').forEach((p) => {
        p.classList.toggle('only-cold', onlyCold);
      });
    });
  });
}

/* =========================================================================
 * Figure 3: Request Breakdown (Warm Local / Cold Local / Offloaded) + Table 3
 * ========================================================================= */
function mountSplit(root: HTMLElement): void {
  root.classList.add('nf-card');

  const ROWS = [
    {
      name: 'All-Local',
      warm: 39,
      cold: 61,
      off: 0,
      hero: false,
      note: 'All-Local keeps everything on the GPU, but KV thrashing forces 61% of prefills to run cold, causing 50.3% SLO misses.',
    },
    {
      name: 'All-Remote',
      warm: 0,
      cold: 0,
      off: 100,
      hero: false,
      note: 'All-Remote meets SLOs but incurs 100% remote cost ($8.49/hr on this trace) while leaving the local GPU idle.',
    },
    {
      name: 'Lazy',
      warm: 30,
      cold: 33,
      off: 37,
      hero: false,
      note: 'Lazy thrashes the prefix cache down to 30% warm prefills and ends up offloading 37% of requests anyway.',
    },
    {
      name: 'Eager',
      warm: 63,
      cold: 14,
      off: 23,
      hero: false,
      note: 'Eager looks warm (63%) only because it offloads 23% of requests, and 51% of those offloads already had a warm prefix locally.',
    },
    {
      name: 'Nimbus',
      warm: 59,
      cold: 33,
      off: 8,
      hero: true,
      note: 'Nimbus serves 92% of requests locally (59% warm, 33% cold) and offloads just 8%, protecting both the prefix cache and TPOT.',
    },
  ];

  const defaultNote = 'Hover over a row or click a legend pill to compare how each policy uses local GPU compute vs. remote offloading.';

  root.innerHTML = `
    <div class="nf-head">
      <div>
        <h3>Where every coding request actually ran</h3>
        <p class="sub">Share of requests served warm from local cache, computed cold locally, or offloaded to the cloud (1× H100).</p>
      </div>
    </div>
    <div class="nf-split-legend" role="group" aria-label="Highlight category">
      <button type="button" class="nf-leg-btn" data-cat="warm"><span class="nf-leg-chip warm"></span>Local · warm cache</button>
      <button type="button" class="nf-leg-btn" data-cat="cold"><span class="nf-leg-chip cold"></span>Local · cold prefill</button>
      <button type="button" class="nf-leg-btn" data-cat="off"><span class="nf-leg-chip off"></span>Offloaded to cloud</button>
    </div>
    <div class="nf-bars" data-el="bars">
      ${ROWS.map(
        (r, i) => `
        <div class="nf-bar-row${r.hero ? ' is-hero' : ''}" data-row="${i}">
          <span class="nf-bar-label">${r.name}</span>
          <div class="nf-bar-track">
            <div class="nf-seg warm" data-w="${r.warm}" style="width:0%">${r.warm >= 10 ? r.warm + '%' : ''}</div>
            <div class="nf-seg cold" data-w="${r.cold}" style="width:0%">${r.cold >= 10 ? r.cold + '%' : ''}</div>
            <div class="nf-seg off" data-w="${r.off}" style="width:0%">${r.off >= 7 ? r.off + '%' : ''}</div>
          </div>
          <span class="nf-bar-stat">${100 - r.off}% local</span>
        </div>`,
      ).join('')}
    </div>
    <p class="nf-split-note" data-el="note">${defaultNote}</p>
  `;

  const barsEl = root.querySelector<HTMLElement>('[data-el="bars"]')!;
  const noteEl = root.querySelector<HTMLParagraphElement>('[data-el="note"]')!;

  function animateIn(): void {
    root.querySelectorAll<HTMLElement>('[data-w]').forEach((el) => {
      el.style.width = `${el.dataset.w}%`;
    });
  }

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          requestAnimationFrame(animateIn);
          io.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    io.observe(root);
  } else {
    animateIn();
  }

  let lockedCat: string | null = null;
  root.querySelectorAll<HTMLButtonElement>('.nf-leg-btn').forEach((btn) => {
    const cat = btn.dataset.cat!;
    btn.addEventListener('click', () => {
      lockedCat = lockedCat === cat ? null : cat;
      if (lockedCat) barsEl.dataset.focus = lockedCat;
      else delete barsEl.dataset.focus;
      root.querySelectorAll<HTMLButtonElement>('.nf-leg-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.cat === lockedCat);
      });
    });
    btn.addEventListener('mouseenter', () => {
      if (!lockedCat) barsEl.dataset.focus = cat;
    });
    btn.addEventListener('mouseleave', () => {
      if (!lockedCat) delete barsEl.dataset.focus;
    });
  });

  root.querySelectorAll<HTMLElement>('.nf-bar-row').forEach((row) => {
    const idx = Number(row.dataset.row);
    row.addEventListener('mouseenter', () => {
      noteEl.textContent = ROWS[idx].note;
    });
    row.addEventListener('mouseleave', () => {
      noteEl.textContent = defaultNote;
    });
  });
}

/* =========================================================================
 * Figure 7: Local Goodput vs. Target Load
 * ========================================================================= */
function mountGoodput(root: HTMLElement): void {
  root.classList.add('nf-card');

  interface GoodputSeries {
    key: 'nimbus' | 'eager' | 'lazy' | 'local';
    name: string;
    color: string;
    dash: string;
    width: number;
    vals: number[];
  }
  interface GoodputMode {
    sub: string;
    loads: number[];
    yMax: number;
    yTicks: number[];
    badge: string;
    series: GoodputSeries[];
  }

  const GP_DATA: Record<ModeKey, GoodputMode> = {
    h100: {
      sub: '1× H100 · SGLang · Qwen3.6-35B-A3B · on-time local requests/s',
      loads: [0.4, 0.6, 0.8, 1.0],
      yMax: 0.62,
      yTicks: [0, 0.2, 0.4, 0.6],
      badge: '4.4× vs. All-Local',
      series: [
        { key: 'nimbus', name: 'Nimbus', color: '#a51c30', dash: '', width: 3.2, vals: [0.30843, 0.40065, 0.52917, 0.55343] },
        { key: 'eager', name: 'Eager', color: '#2463c9', dash: '7 4', width: 2.3, vals: [0.28852, 0.33278, 0.37648, 0.33509] },
        { key: 'lazy', name: 'Lazy', color: '#c27803', dash: '6 3 2 3', width: 2.2, vals: [0.30204, 0.22769, 0.19093, 0.16241] },
        { key: 'local', name: 'All-Local', color: '#71717a', dash: '2.5 3.5', width: 2.2, vals: [0.30454, 0.22519, 0.17176, 0.12648] },
      ],
    },
    spark: {
      sub: '1× DGX Spark · llama.cpp · GPT-OSS-20B · on-time local requests/s',
      loads: [0.7, 0.8, 0.9, 1.0],
      yMax: 0.105,
      yTicks: [0, 0.025, 0.05, 0.075, 0.1],
      badge: '2.3× vs. All-Local',
      series: [
        { key: 'nimbus', name: 'Nimbus', color: '#a51c30', dash: '', width: 3.2, vals: [0.07806, 0.08111, 0.08694, 0.09093] },
        { key: 'lazy', name: 'Lazy', color: '#c27803', dash: '6 3 2 3', width: 2.2, vals: [0.07056, 0.06306, 0.07139, 0.06352] },
        { key: 'eager', name: 'Eager', color: '#2463c9', dash: '7 4', width: 2.3, vals: [0.07028, 0.0625, 0.06583, 0.0587] },
        { key: 'local', name: 'All-Local', color: '#71717a', dash: '2.5 3.5', width: 2.2, vals: [0.06861, 0.06222, 0.06806, 0.03944] },
      ],
    },
  };

  root.innerHTML = `
    <div class="nf-head">
      <div>
        <h3>How much useful work your local GPU delivers under load</h3>
        <p class="sub" data-el="sub"></p>
      </div>
      <div class="nf-tabs" role="tablist" aria-label="Deployment hardware">
        <button type="button" role="tab" class="nf-tab active" data-target="h100" aria-selected="true">H100</button>
        <button type="button" role="tab" class="nf-tab" data-target="spark" aria-selected="false">DGX Spark</button>
      </div>
    </div>
    <div class="nf-stage">
      <div class="nf-scroll"><svg class="nf-svg" viewBox="0 0 680 296" role="img" aria-label="Line chart of local goodput versus target load showing Nimbus climbing while baselines plateau or drop.">
        <defs>
          <linearGradient id="nf-gp-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#a51c30" stop-opacity="0.16" />
            <stop offset="100%" stop-color="#a51c30" stop-opacity="0.01" />
          </linearGradient>
        </defs>
        <g data-el="body"></g>
      </svg></div>
      <div class="tooltip nf-tip" data-el="tip" role="status" aria-live="polite"></div>
    </div>
  `;

  const svg = root.querySelector<SVGSVGElement>('.nf-svg')!;
  const body = root.querySelector<SVGGElement>('[data-el="body"]')!;
  const subEl = root.querySelector<HTMLParagraphElement>('[data-el="sub"]')!;
  const tip = root.querySelector<HTMLDivElement>('[data-el="tip"]')!;

  const X0 = 64, X1 = 562, Y0 = 26, Y1 = 246;
  let current: ModeKey = 'h100';

  function render(mode: ModeKey): void {
    current = mode;
    const d = GP_DATA[mode];
    subEl.textContent = d.sub;

    const sx = (idx: number) => X0 + (idx / (d.loads.length - 1)) * (X1 - X0);
    const sy = (v: number) => Y1 - (v / d.yMax) * (Y1 - Y0);

    const gridY = d.yTicks
      .map((t) => {
        const y = sy(t).toFixed(1);
        const lbl = t === 0 ? '0' : mode === 'spark' ? t.toFixed(3).replace(/0+$/, '') : t.toFixed(1);
        return `<line x1="${X0}" y1="${y}" x2="${X1}" y2="${y}" stroke="#ebebea" />` +
          `<text x="${X0 - 8}" y="${(Number(y) + 4).toFixed(1)}" text-anchor="end" class="nf-ticks-txt">${lbl}</text>`;
      })
      .join('');

    const gridX = d.loads
      .map((l, i) => {
        const x = sx(i).toFixed(1);
        return `<line x1="${x}" y1="${Y0}" x2="${x}" y2="${Y1}" stroke="#f2f2ef" />` +
          `<text x="${x}" y="${Y1 + 18}" text-anchor="middle" class="nf-ticks-txt">${l.toFixed(1)}</text>`;
      })
      .join('');

    const nimbus = d.series[0];
    const areaPts = nimbus.vals.map((v, i) => `${sx(i).toFixed(1)},${sy(v).toFixed(1)}`).join(' L ');
    const areaPath = `M ${X0},${Y1} L ${areaPts} L ${X1},${Y1} Z`;

    const lines = d.series
      .slice()
      .reverse()
      .map((s) => {
        const pathD = s.vals.map((v, i) => `${i === 0 ? 'M' : 'L'} ${sx(i).toFixed(1)} ${sy(v).toFixed(1)}`).join(' ');
        const dots = s.vals
          .map(
            (v, i) =>
              `<circle cx="${sx(i).toFixed(1)}" cy="${sy(v).toFixed(1)}" r="${s.key === 'nimbus' ? 5.5 : 4.2}" fill="${s.color}" stroke="#ffffff" stroke-width="2" />`,
          )
          .join('');
        return `<path class="nf-gp-line" d="${pathD}" stroke="${s.color}" stroke-width="${s.width}" ${s.dash ? `stroke-dasharray="${s.dash}"` : ''} />${dots}`;
      })
      .join('');

    // De-collided end-of-line labels
    const rawLabels = d.series.map((s) => ({
      name: s.name,
      color: s.color,
      hero: s.key === 'nimbus',
      y: sy(s.vals[s.vals.length - 1]),
    }));
    rawLabels.sort((a, b) => a.y - b.y);
    for (let i = 1; i < rawLabels.length; i++) {
      if (rawLabels[i].y - rawLabels[i - 1].y < 18) {
        rawLabels[i].y = rawLabels[i - 1].y + 18;
      }
    }
    const endLabels = rawLabels
      .map(
        (l) =>
          `<text x="${X1 + 12}" y="${(l.y + 4).toFixed(1)}" fill="${l.color}" font-family="var(--sans)" font-size="${l.hero ? 13 : 11.5}" font-weight="${l.hero ? 700 : 600}">${l.name}</text>`,
      )
      .join('');

    const peakY = sy(nimbus.vals[nimbus.vals.length - 1]);
    const hits = d.loads
      .map((_, i) => {
        const x = sx(i);
        const w = (X1 - X0) / d.loads.length;
        return `<rect class="nf-gp-hit" data-idx="${i}" x="${(x - w / 2).toFixed(1)}" y="${Y0}" width="${w.toFixed(1)}" height="${Y1 - Y0}" />`;
      })
      .join('');

    body.innerHTML = `
      <rect x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}" rx="8" fill="#fcfcfa" stroke="#ecece9" />
      <g font-family="var(--sans)" font-size="11" fill="#6b6b76">${gridY}${gridX}</g>
      <g class="nf-gp-reveal">
        <path d="${areaPath}" fill="url(#nf-gp-area)" />
        ${lines}
      </g>
      ${endLabels}
      <g transform="translate(${X0 + 14}, ${Y0 + 12})">
        <rect x="0" y="0" width="128" height="24" rx="12" fill="#fbeef0" stroke="#e7b6be" />
        <text x="64" y="15.5" text-anchor="middle" fill="#a51c30" font-family="var(--sans)" font-size="10.5" font-weight="700">${d.badge}</text>
      </g>
      <text x="${(X0 + X1) / 2}" y="286" text-anchor="middle" class="nf-axis-lbl">Target load (fraction of local capacity)</text>
      <text x="18" y="${(Y0 + Y1) / 2}" text-anchor="middle" transform="rotate(-90 18 ${(Y0 + Y1) / 2})" class="nf-axis-lbl">Local goodput (req/s)</text>
      <line class="nf-gp-crosshair" data-el="ch" x1="${X0}" y1="${Y0}" x2="${X0}" y2="${Y1}" />
      ${hits}
    `;
    void peakY;

    const ch = body.querySelector<SVGLineElement>('[data-el="ch"]')!;
    body.querySelectorAll<SVGRectElement>('.nf-gp-hit').forEach((r) => {
      const idx = Number(r.dataset.idx);
      r.addEventListener('mouseenter', () => {
        const x = sx(idx);
        ch.setAttribute('x1', x.toFixed(1));
        ch.setAttribute('x2', x.toFixed(1));
        ch.style.opacity = '1';
        const rect = svg.getBoundingClientRect();
        const stage = tip.parentElement!.getBoundingClientRect();
        const px = rect.left - stage.left + (x / 680) * rect.width;
        const py = (sy(d.series[0].vals[idx]) / 296) * rect.height;
        const rows = d.series
          .map(
            (s) =>
              `<div class="nf-trow"><span><i style="display:inline-block;width:7px;height:7px;border-radius:50%;background:${s.color};margin-right:6px"></i>${s.name}</span><span>${s.vals[idx].toFixed(3)} req/s</span></div>`,
          )
          .join('');
        tip.innerHTML = `<b>Target load ${d.loads[idx].toFixed(1)}</b>${rows}`;
        tip.style.left = `${Math.max(115, Math.min(stage.width - 115, px))}px`;
        tip.style.top = `${Math.max(96, py + 12)}px`;
        tip.style.opacity = '1';
      });
      r.addEventListener('mouseleave', () => {
        ch.style.opacity = '0';
        tip.style.opacity = '0';
      });
    });

    root.querySelectorAll<HTMLButtonElement>('.nf-tab').forEach((btn) => {
      const active = btn.dataset.target === mode;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
  }

  root.querySelectorAll<HTMLButtonElement>('.nf-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      tip.style.opacity = '0';
      render(btn.dataset.target as ModeKey);
    });
  });

  render('h100');
}

/* =========================================================================
 * Figure 4: Unified Nimbus Architecture & Deployment Topologies
 * ========================================================================= */
function mountArchitecture(root: HTMLElement): void {
  root.classList.add('nf-card');

  const INFO: Record<string, string> = {
    users: 'Applications send standard OpenAI-compatible requests; Nimbus decides per request whether to serve locally or offload.',
    queue: 'Waiting queue holds incoming requests until either an engine step admits them locally or their remote cutoff arrives.',
    states: 'States mirrors live engine occupancy: active decodes, KV-pool usage, and cached prefixes from engine events and streamed tokens.',
    timing: 'Calibrated step-timing model predicts prefill and decode latency for the exact (engine, model, GPU) deployment (~8 min offline calibration).',
    planner: 'Planner runs Certified Commitment on state snapshots, dispatching admissible local batches or offloading at the remote cutoff.',
    remote: 'Offloaded requests are sent to your serverless API or a multi-provider router like RouteWise.',
    local: 'Admitted requests run directly on your local inference engine and stream KV-cache events and token updates back to States.',
  };

  const defaultNote = 'Hover over any block to inspect how requests, live engine state, and scheduling decisions flow through Nimbus.';

  root.innerHTML = `
    <div class="nf-head">
      <div>
        <h3>Inside Nimbus</h3>
        <p class="sub">Colocated live state, a calibrated timing model, and Certified Commitment.</p>
      </div>
    </div>
    <div class="nf-stage">
      <div class="nf-scroll"><svg class="nf-svg nf-arch-svg" viewBox="0 0 680 284" role="img" aria-label="Nimbus architecture showing requests entering the waiting queue, live engine updates feeding States, Timing model feeding Planner, Planner sending local or offload decisions to the gate, and routing to Local engine or Remote API.">
        <defs>
          <marker id="nfa-ink" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0,1 L9,5 L0,9 z" fill="#3f3f46" />
          </marker>
          <marker id="nfa-crimson" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0,1 L9,5 L0,9 z" fill="#a51c30" />
          </marker>
          <marker id="nfa-green" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0,1 L9,5 L0,9 z" fill="#0f8a5f" />
          </marker>
          <marker id="nfa-blue" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0,1 L9,5 L0,9 z" fill="#2463c9" />
          </marker>
        </defs>

        <!-- Nimbus outer container -->
        <rect x="154" y="10" width="350" height="238" rx="14" fill="#fdf6f7" stroke="#a51c30" stroke-width="1.8" />
        <rect x="168" y="20" width="64" height="20" rx="10" fill="#a51c30" />
        <text x="200" y="33.5" text-anchor="middle" fill="#ffffff" font-family="var(--sans)" font-size="11" font-weight="700">Nimbus</text>

        <!-- Users -> Waiting queue (generous gap for "requests") -->
        <line x1="84" y1="82" x2="168" y2="82" stroke="#3f3f46" stroke-width="1.8" marker-end="url(#nfa-ink)" />
        <text x="119" y="73" text-anchor="middle" fill="#3f3f46" font-family="var(--sans)" font-size="11" font-weight="600">requests</text>

        <!-- Waiting queue -> Decision gate -->
        <line x1="294" y1="82" x2="318" y2="82" stroke="#3f3f46" stroke-width="1.7" marker-end="url(#nfa-ink)" />

        <!-- Decision gate -> Remote API (offload) -->
        <path d="M 334 68 L 334 48 L 542 48" fill="none" stroke="#2463c9" stroke-width="2" stroke-dasharray="6 4" class="nf-arch-flow" marker-end="url(#nfa-blue)" />
        <text x="434" y="40" text-anchor="middle" fill="#2463c9" font-family="var(--sans)" font-size="11" font-weight="700">offload</text>

        <!-- Decision gate -> Local engine (local) -->
        <path d="M 348 82 L 524 82 L 524 176 L 542 176" fill="none" stroke="#0f8a5f" stroke-width="2.1" marker-end="url(#nfa-green)" />
        <text x="434" y="75" text-anchor="middle" fill="#0f8a5f" font-family="var(--sans)" font-size="11" font-weight="700">local</text>

        <!-- Waiting queue -> States (arrivals) -->
        <line x1="233" y1="114" x2="233" y2="174" stroke="#6b6b76" stroke-width="1.5" stroke-dasharray="4 3" marker-end="url(#nfa-ink)" />
        <text x="241" y="147" fill="#52525b" font-family="var(--sans)" font-size="10.5" font-weight="500">arrivals</text>

        <!-- Timing model -> Planner -->
        <line x1="429" y1="154" x2="429" y2="174" stroke="#6b6b76" stroke-width="1.5" stroke-dasharray="4 3" marker-end="url(#nfa-ink)" />

        <!-- States <-> Planner -->
        <line x1="294" y1="196" x2="368" y2="196" stroke="#3f3f46" stroke-width="1.5" marker-end="url(#nfa-ink)" />
        <text x="333" y="189" text-anchor="middle" fill="#52525b" font-family="var(--sans)" font-size="10">snapshots</text>
        <line x1="372" y1="216" x2="298" y2="216" stroke="#6b6b76" stroke-width="1.4" stroke-dasharray="4 3" marker-end="url(#nfa-ink)" />
        <text x="333" y="229" text-anchor="middle" fill="#52525b" font-family="var(--sans)" font-size="10">actions</text>

        <!-- Planner -> Decision gate (decisions) -->
        <path d="M 388 178 L 388 166 L 334 166 L 334 98" fill="none" stroke="#a51c30" stroke-width="1.8" stroke-dasharray="5 3.5" class="nf-arch-flow" marker-end="url(#nfa-crimson)" />
        <text x="326" y="136" text-anchor="end" fill="#a51c30" font-family="var(--sans)" font-size="10.5" font-weight="700">decisions</text>

        <!-- Local engine -> States (engine updates) -->
        <path d="M 607 204 L 607 266 L 233 266 L 233 234" fill="none" stroke="#0f8a5f" stroke-width="1.6" stroke-dasharray="5 4" class="nf-arch-flow-slow" marker-end="url(#nfa-green)" />
        <rect x="368" y="256" width="104" height="20" rx="10" fill="#ffffff" stroke="#c8e8dc" />
        <text x="420" y="269.5" text-anchor="middle" fill="#0f8a5f" font-family="var(--sans)" font-size="10.5" font-weight="600">engine updates</text>

        <!-- Decision Gate diamond -->
        <g transform="translate(334, 82)">
          <polygon points="0,-13 13,0 0,13 -13,0" fill="#ffffff" stroke="#a51c30" stroke-width="2" />
          <circle r="3.2" fill="#a51c30" />
        </g>

        <!-- Users -->
        <g class="nf-arch-node" data-node="users" tabindex="0">
          <rect x="12" y="54" width="72" height="56" rx="10" fill="#ffffff" stroke="#3f3f46" stroke-width="1.5" />
          <circle cx="48" cy="71" r="4.8" fill="#52525b" />
          <path d="M39.5 83.5c0-4.2 17-4.2 17 0" fill="#52525b" />
          <text x="48" y="100" text-anchor="middle" fill="#18181b" font-family="var(--sans)" font-size="12" font-weight="700">Users</text>
        </g>

        <!-- Waiting queue -->
        <g class="nf-arch-node" data-node="queue" tabindex="0">
          <rect x="172" y="50" width="122" height="64" rx="10" fill="#ffffff" stroke="#a1a1aa" stroke-width="1.4" />
          <text x="233" y="72" text-anchor="middle" fill="#18181b" font-family="var(--sans)" font-size="12" font-weight="700">Waiting queue</text>
          <g transform="translate(192, 83)">
            <rect x="0" y="0" width="11" height="16" rx="2.5" fill="#f4f4f5" stroke="#d4d4d8" />
            <rect x="14" y="0" width="11" height="16" rx="2.5" fill="#f4f4f5" stroke="#d4d4d8" />
            <rect x="28" y="0" width="11" height="16" rx="2.5" fill="#fbeef0" stroke="#e4a5af" />
            <rect x="42" y="0" width="11" height="16" rx="2.5" fill="#f6d5da" stroke="#c96b79" />
            <rect x="56" y="0" width="11" height="16" rx="2.5" fill="#edb5be" stroke="#a51c30" />
            <rect x="70" y="0" width="11" height="16" rx="2.5" fill="#a51c30" stroke="#7f1424" />
          </g>
        </g>

        <!-- States -->
        <g class="nf-arch-node" data-node="states" tabindex="0">
          <rect x="172" y="178" width="122" height="52" rx="10" fill="#ffffff" stroke="#a1a1aa" stroke-width="1.4" />
          <g transform="translate(196, 195)" fill="none" stroke="#3f3f46" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <rect x="0.5" y="0.5" width="16" height="16" rx="3" fill="#f7f6f3" />
            <circle cx="4.5" cy="5" r="0.9" fill="#3f3f46" stroke="none" />
            <line x1="7.5" y1="5" x2="13" y2="5" />
            <circle cx="4.5" cy="8.5" r="0.9" fill="#3f3f46" stroke="none" />
            <line x1="7.5" y1="8.5" x2="13" y2="8.5" />
            <circle cx="4.5" cy="12" r="0.9" fill="#3f3f46" stroke="none" />
            <line x1="7.5" y1="12" x2="11.5" y2="12" />
          </g>
          <text x="220" y="208.5" fill="#18181b" font-family="var(--sans)" font-size="12.5" font-weight="700">States</text>
        </g>

        <!-- Timing model -->
        <g class="nf-arch-node" data-node="timing" tabindex="0">
          <rect x="372" y="110" width="114" height="44" rx="10" fill="#ffffff" stroke="#a1a1aa" stroke-width="1.4" />
          <g transform="translate(381, 124)" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <path d="M1 1 V14 H15" stroke="#52525b" stroke-width="1.5" />
            <path d="M3.5 11.5 Q8.5 10.5 13.5 3.5" stroke="#a51c30" stroke-width="1.8" />
            <circle cx="13.5" cy="3.5" r="1.6" fill="#a51c30" />
          </g>
          <text x="402" y="136.5" fill="#18181b" font-family="var(--sans)" font-size="11.5" font-weight="700">Timing model</text>
        </g>

        <!-- Planner -->
        <g class="nf-arch-node" data-node="planner" tabindex="0">
          <rect x="372" y="178" width="114" height="52" rx="10" fill="#fbeef0" stroke="#a51c30" stroke-width="1.8" />
          <g transform="translate(389, 195.5)" fill="none" stroke="#a51c30" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <rect x="0.5" y="0.5" width="16" height="16" rx="4" fill="#ffffff" />
            <path d="M4.8 8.8 L7.4 11.4 L12.4 5.8" stroke-width="1.9" />
          </g>
          <text x="413" y="208.5" fill="#a51c30" font-family="var(--sans)" font-size="13" font-weight="700">Planner</text>
        </g>

        <!-- Remote API -->
        <g class="nf-arch-node" data-node="remote" tabindex="0">
          <rect x="546" y="22" width="122" height="52" rx="10" fill="#eaf1fc" stroke="#2463c9" stroke-width="1.6" />
          <text x="607" y="53" text-anchor="middle" fill="#1e52a8" font-family="var(--sans)" font-size="12.5" font-weight="700">Remote API</text>
        </g>

        <!-- Local engine -->
        <g class="nf-arch-node" data-node="local" tabindex="0">
          <rect x="546" y="148" width="122" height="56" rx="10" fill="#e9f7f1" stroke="#0f8a5f" stroke-width="1.6" />
          <text x="607" y="181" text-anchor="middle" fill="#0c6e4c" font-family="var(--sans)" font-size="12.5" font-weight="700">Local engine</text>
        </g>
      </svg></div>
    </div>
    <p class="nf-arch-note" data-el="note">${defaultNote}</p>
  `;

  const svg = root.querySelector<SVGSVGElement>('.nf-arch-svg')!;
  const noteEl = root.querySelector<HTMLParagraphElement>('[data-el="note"]')!;
  const nodes = root.querySelectorAll<SVGGElement>('.nf-arch-node');

  nodes.forEach((n) => {
    const key = n.dataset.node!;
    const activate = () => {
      svg.classList.add('is-dim');
      nodes.forEach((other) => other.classList.toggle('is-active', other === n));
      noteEl.textContent = INFO[key] ?? defaultNote;
    };
    const clear = () => {
      svg.classList.remove('is-dim');
      nodes.forEach((other) => other.classList.remove('is-active'));
      noteEl.textContent = defaultNote;
    };
    n.addEventListener('mouseenter', activate);
    n.addEventListener('focus', activate);
    n.addEventListener('mouseleave', clear);
    n.addEventListener('blur', clear);
  });
}

/* =========================================================================
 * Figure 5: Interactive Certified Commitment Walkthrough
 * ========================================================================= */
function mountCommitment(root: HTMLElement): void {
  root.classList.add('nf-card');

  const STEPS = {
    commit: {
      sub: "At B's remote cutoff: the planner finds a schedule meeting every SLO, so B commits locally.",
      explain: 'B hits its remote cutoff while A is prefilling. Simulating forward shows the engine can decode A, prefill B before its TTFT deadline, and decode both on pace, so Nimbus commits B locally.',
      nextLabel: 'Next: D hits cutoff →',
      nextKey: 'offload' as const,
      svg: `
        <defs>
          <pattern id="nfcc-hatch-green" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="7" height="7" fill="#eef9f4" />
            <line x1="0" y1="0" x2="0" y2="7" stroke="#6cc2a0" stroke-width="2.2" />
          </pattern>
        </defs>
        <!-- Swimlane backgrounds -->
        <rect x="68" y="34" width="592" height="58" rx="6" fill="#fcfcfa" stroke="#ecece9" />
        <rect x="68" y="100" width="592" height="38" rx="6" fill="#fcfcfa" stroke="#ecece9" />
        <rect x="68" y="146" width="592" height="36" rx="6" fill="#fcfcfa" stroke="#ecece9" />

        <!-- Planner lookahead zone -->
        <rect x="268" y="28" width="392" height="158" rx="8" fill="#f5f8fe" stroke="#d8e4fb" stroke-width="1" />
        <text x="650" y="42" text-anchor="end" fill="#2463c9" font-family="var(--sans)" font-size="10" font-weight="600" font-style="italic">Planner's lookahead</text>

        <!-- Lane labels -->
        <g font-family="var(--sans)" font-size="11.5" font-weight="700" fill="#3f3f46" text-anchor="end">
          <text x="60" y="67">Queue</text>
          <text x="60" y="123">Engine</text>
          <text x="60" y="168">Remote</text>
        </g>

        <!-- Arrival guides -->
        <g stroke="#d4d4d8" stroke-width="1" stroke-dasharray="2.5 3">
          <line x1="88" y1="26" x2="88" y2="188" />
          <line x1="122" y1="26" x2="122" y2="188" />
          <line x1="210" y1="26" x2="210" y2="188" />
        </g>
        <g font-family="var(--sans)" font-size="11" font-weight="700" fill="#52525b" text-anchor="middle">
          <text x="88" y="20">A</text>
          <text x="122" y="20">B</text>
          <text x="210" y="20">C</text>
        </g>

        <!-- Past state (left of now) -->
        <rect x="122" y="40" width="146" height="22" rx="4" fill="#ffffff" stroke="#a1a1aa" stroke-width="1.3" />
        <text x="195" y="55" text-anchor="middle" fill="#18181b" font-family="var(--sans)" font-size="11.5" font-weight="700">B</text>
        <rect x="210" y="66" width="58" height="22" rx="4" fill="#ffffff" stroke="#a1a1aa" stroke-width="1.3" />
        <text x="239" y="81" text-anchor="middle" fill="#18181b" font-family="var(--sans)" font-size="11.5" font-weight="700">C</text>
        <rect x="88" y="105" width="180" height="28" rx="4" fill="#e6f6ef" stroke="#0f8a5f" stroke-width="1.5" />
        <text x="178" y="123" text-anchor="middle" fill="#0c6e4c" font-family="var(--sans)" font-size="12" font-weight="700">A</text>

        <!-- Planned future (animated in) -->
        <g class="nf-cc-fade">
          <!-- B committed in queue -->
          <rect x="268" y="40" width="54" height="22" rx="4" fill="#fbeef0" stroke="#a51c30" stroke-width="1.6" stroke-dasharray="4 3" />
          <line x1="322" y1="51" x2="394" y2="51" stroke="#6b6b76" stroke-width="1.3" stroke-dasharray="3 2.5" />

          <!-- B's deadline -->
          <line x1="398" y1="42" x2="398" y2="140" stroke="#0f8a5f" stroke-width="1.6" stroke-dasharray="4 3" />
          <rect x="405" y="41" width="118" height="20" rx="10" fill="#e9f7f1" stroke="#b6e2d0" />
          <text x="464" y="54.5" text-anchor="middle" fill="#0f8a5f" font-family="var(--sans)" font-size="10.5" font-weight="700">✓ B's deadline met</text>

          <!-- Planned Engine blocks -->
          <rect x="268" y="105" width="26" height="28" rx="3" fill="#e6f6ef" stroke="#0f8a5f" stroke-width="1.3" stroke-dasharray="4 3" />
          <rect x="294" y="105" width="28" height="28" rx="3" fill="url(#nfcc-hatch-green)" stroke="#0f8a5f" stroke-width="1.3" stroke-dasharray="4 3" />
          <rect x="301" y="110" width="14" height="18" rx="4" fill="#ffffff" fill-opacity="0.88" />
          <text x="308" y="123" text-anchor="middle" fill="#0c6e4c" font-family="var(--sans)" font-size="11" font-weight="700">A</text>
          <rect x="322" y="105" width="38" height="28" rx="3" fill="#dff4ea" stroke="#0f8a5f" stroke-width="1.5" stroke-dasharray="4 3" />
          <text x="341" y="123" text-anchor="middle" fill="#0c6e4c" font-family="var(--sans)" font-size="11.5" font-weight="700">B</text>
          <rect x="360" y="105" width="290" height="28" rx="4" fill="url(#nfcc-hatch-green)" stroke="#0f8a5f" stroke-width="1.3" stroke-dasharray="4 3" />
          <rect x="486" y="110" width="38" height="18" rx="4" fill="#ffffff" fill-opacity="0.88" />
          <text x="505" y="123" text-anchor="middle" fill="#0c6e4c" font-family="var(--sans)" font-size="11.5" font-weight="700">A, B</text>
        </g>

        <!-- Now playhead -->
        <line x1="268" y1="24" x2="268" y2="190" stroke="#18181b" stroke-width="2.2" />
        <rect x="249" y="6" width="38" height="18" rx="9" fill="#18181b" />
        <text x="268" y="18.5" text-anchor="middle" fill="#ffffff" font-family="var(--sans)" font-size="10" font-weight="700">now</text>

        <!-- Time axis -->
        <line x1="68" y1="196" x2="652" y2="196" stroke="#71717a" stroke-width="1.3" />
        <polygon points="652,193 660,196 652,199" fill="#71717a" />
        <text x="646" y="211" text-anchor="end" fill="#6b6b76" font-family="var(--sans)" font-size="10.5" font-weight="600">Time</text>
      `,
    },
    offload: {
      sub: "At D's remote cutoff: protecting active TPOT budgets pushes D past its deadline, so D offloads on time.",
      explain: "C joined B's batch and A, B, C are decoding. At D's cutoff, finishing active decodes first pushes D's local prefill past its TTFT deadline, so Nimbus offloads D immediately to the remote API.",
      nextLabel: '← Back to Step 1',
      nextKey: 'commit' as const,
      svg: `
        <defs>
          <pattern id="nfcc-hatch-green2" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="7" height="7" fill="#eef9f4" />
            <line x1="0" y1="0" x2="0" y2="7" stroke="#6cc2a0" stroke-width="2.2" />
          </pattern>
          <pattern id="nfcc-hatch-blue" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="7" height="7" fill="#edf3fd" />
            <line x1="0" y1="0" x2="0" y2="7" stroke="#85aee8" stroke-width="2.2" />
          </pattern>
          <marker id="nfcc-arr-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0,1 L9,5 L0,9 z" fill="#2463c9" />
          </marker>
        </defs>
        <!-- Swimlane backgrounds -->
        <rect x="68" y="34" width="592" height="58" rx="6" fill="#fcfcfa" stroke="#ecece9" />
        <rect x="68" y="100" width="592" height="38" rx="6" fill="#fcfcfa" stroke="#ecece9" />
        <rect x="68" y="146" width="592" height="36" rx="6" fill="#fcfcfa" stroke="#ecece9" />

        <!-- Planner lookahead zone -->
        <rect x="460" y="28" width="200" height="158" rx="8" fill="#f5f8fe" stroke="#d8e4fb" stroke-width="1" />
        <text x="650" y="42" text-anchor="end" fill="#2463c9" font-family="var(--sans)" font-size="10" font-weight="600" font-style="italic">Planner's lookahead</text>

        <!-- Lane labels -->
        <g font-family="var(--sans)" font-size="11.5" font-weight="700" fill="#3f3f46" text-anchor="end">
          <text x="60" y="67">Queue</text>
          <text x="60" y="123">Engine</text>
          <text x="60" y="168">Remote</text>
        </g>

        <!-- Arrival guides -->
        <g stroke="#d4d4d8" stroke-width="1" stroke-dasharray="2.5 3">
          <line x1="88" y1="26" x2="88" y2="188" />
          <line x1="122" y1="26" x2="122" y2="188" />
          <line x1="210" y1="26" x2="210" y2="188" />
          <line x1="398" y1="26" x2="398" y2="188" />
        </g>
        <g font-family="var(--sans)" font-size="11" font-weight="700" fill="#52525b" text-anchor="middle">
          <text x="88" y="20">A</text>
          <text x="122" y="20">B</text>
          <text x="210" y="20">C</text>
          <text x="398" y="20">D</text>
        </g>

        <!-- Past state (left of now) -->
        <rect x="122" y="40" width="146" height="22" rx="4" fill="#ffffff" stroke="#a1a1aa" stroke-width="1.3" />
        <text x="195" y="55" text-anchor="middle" fill="#18181b" font-family="var(--sans)" font-size="11.5" font-weight="700">B</text>
        <rect x="268" y="40" width="54" height="22" rx="4" fill="#fbeef0" stroke="#a51c30" stroke-width="1.5" />
        <rect x="210" y="66" width="112" height="22" rx="4" fill="#ffffff" stroke="#a1a1aa" stroke-width="1.3" />
        <text x="266" y="81" text-anchor="middle" fill="#18181b" font-family="var(--sans)" font-size="11.5" font-weight="700">C</text>
        <rect x="398" y="40" width="62" height="22" rx="4" fill="#ffffff" stroke="#a1a1aa" stroke-width="1.3" />
        <text x="429" y="55" text-anchor="middle" fill="#18181b" font-family="var(--sans)" font-size="11.5" font-weight="700">D</text>

        <!-- Past engine execution -->
        <rect x="88" y="105" width="206" height="28" rx="4" fill="#e6f6ef" stroke="#0f8a5f" stroke-width="1.5" />
        <text x="191" y="123" text-anchor="middle" fill="#0c6e4c" font-family="var(--sans)" font-size="12" font-weight="700">A</text>
        <rect x="294" y="105" width="28" height="28" rx="3" fill="url(#nfcc-hatch-green2)" stroke="#0f8a5f" stroke-width="1.4" />
        <rect x="301" y="110" width="14" height="18" rx="4" fill="#ffffff" fill-opacity="0.9" />
        <text x="308" y="123" text-anchor="middle" fill="#0c6e4c" font-family="var(--sans)" font-size="11" font-weight="700">A</text>
        <rect x="322" y="105" width="62" height="28" rx="3" fill="#dff4ea" stroke="#0f8a5f" stroke-width="1.5" />
        <text x="353" y="123" text-anchor="middle" fill="#0c6e4c" font-family="var(--sans)" font-size="11.5" font-weight="700">B, C</text>
        <rect x="384" y="105" width="76" height="28" rx="3" fill="url(#nfcc-hatch-green2)" stroke="#0f8a5f" stroke-width="1.4" />
        <rect x="396" y="110" width="52" height="18" rx="4" fill="#ffffff" fill-opacity="0.9" />
        <text x="422" y="123" text-anchor="middle" fill="#0c6e4c" font-family="var(--sans)" font-size="11" font-weight="700">A, B, C</text>

        <!-- Planned future (animated in) -->
        <g class="nf-cc-fade">
          <!-- D deadline line -->
          <line x1="578" y1="48" x2="578" y2="184" stroke="#a51c30" stroke-width="1.7" stroke-dasharray="4 3" />
          <line x1="460" y1="51" x2="574" y2="51" stroke="#6b6b76" stroke-width="1.2" stroke-dasharray="3 2.5" />
          <text x="520" y="84" text-anchor="middle" fill="#a51c30" font-family="var(--sans)" font-size="10.5" font-weight="700">D's deadline</text>

          <!-- Local plan would miss deadline -->
          <rect x="460" y="105" width="52" height="28" rx="3" fill="url(#nfcc-hatch-green2)" stroke="#0f8a5f" stroke-width="1.3" stroke-dasharray="4 3" />
          <rect x="512" y="105" width="66" height="28" rx="3" fill="#e6f6ef" stroke="#0f8a5f" stroke-width="1.3" stroke-dasharray="4 3" />
          <text x="545" y="123" text-anchor="middle" fill="#0c6e4c" font-family="var(--sans)" font-size="11.5" font-weight="700">D</text>
          <rect x="578" y="105" width="32" height="28" rx="3" fill="#fbeef0" stroke="#c93b4b" stroke-width="1.6" stroke-dasharray="3 2.5" />
          <text x="616" y="123" fill="#c93b4b" font-family="var(--sans)" font-size="11" font-weight="700">✕ late</text>

          <!-- Remote execution -->
          <rect x="460" y="150" width="118" height="28" rx="4" fill="#eaf1fc" stroke="#2463c9" stroke-width="1.6" stroke-dasharray="4 3" />
          <text x="519" y="168" text-anchor="middle" fill="#1e52a8" font-family="var(--sans)" font-size="11.5" font-weight="700">D (remote)</text>
          <rect x="578" y="150" width="72" height="28" rx="4" fill="url(#nfcc-hatch-blue)" stroke="#2463c9" stroke-width="1.3" stroke-dasharray="4 3" />
          <text x="614" y="168" text-anchor="middle" fill="#1e52a8" font-family="var(--sans)" font-size="11" font-weight="700">D</text>
        </g>

        <!-- Now playhead -->
        <line x1="460" y1="24" x2="460" y2="190" stroke="#18181b" stroke-width="2.2" />
        <rect x="441" y="6" width="38" height="18" rx="9" fill="#18181b" />
        <text x="460" y="18.5" text-anchor="middle" fill="#ffffff" font-family="var(--sans)" font-size="10" font-weight="700">now</text>

        <!-- Offload arrow, on top of the playhead it runs along -->
        <g class="nf-cc-fade">
          <line x1="460" y1="62" x2="460" y2="147" stroke="#ffffff" stroke-width="6" />
          <line x1="460" y1="62" x2="460" y2="147" stroke="#2463c9" stroke-width="2.2" stroke-dasharray="5 3" marker-end="url(#nfcc-arr-blue)" />
        </g>

        <!-- Time axis -->
        <line x1="68" y1="196" x2="652" y2="196" stroke="#71717a" stroke-width="1.3" />
        <polygon points="652,193 660,196 652,199" fill="#71717a" />
        <text x="646" y="211" text-anchor="end" fill="#6b6b76" font-family="var(--sans)" font-size="10.5" font-weight="600">Time</text>
      `,
    },
  };

  root.innerHTML = `
    <div class="nf-head">
      <div>
        <h3>Certified Commitment in action</h3>
        <p class="sub" data-el="sub"></p>
      </div>
      <div class="nf-tabs" role="tablist" aria-label="Walkthrough step">
        <button type="button" role="tab" class="nf-tab active" data-step="commit" aria-selected="true">1 · Commit B</button>
        <button type="button" role="tab" class="nf-tab" data-step="offload" aria-selected="false">2 · Offload D</button>
      </div>
    </div>
    <div class="nf-stage">
      <div class="nf-scroll"><svg class="nf-svg" viewBox="0 0 680 218" data-el="svg" role="img" aria-label="Step-by-step timeline showing Certified Commitment committing request B locally and offloading request D on time."></svg></div>
    </div>
    <div class="nf-cc-legend">
      <span><i class="nf-cc-box" style="background:#ffffff;border:1.3px solid #a1a1aa"></i>Waiting</span>
      <span><i class="nf-cc-box" style="background:#fbeef0;border:1.3px solid #a51c30"></i>Committed</span>
      <span><i class="nf-cc-box" style="background:#dff4ea;border:1.3px solid #0f8a5f"></i>Prefilling</span>
      <span><i class="nf-cc-box" style="background:repeating-linear-gradient(45deg,#eef9f4,#eef9f4 3px,#8fd2b7 3px,#8fd2b7 5px);border:1.2px solid #0f8a5f"></i>Decoding</span>
      <span><i class="nf-cc-box" style="background:#eaf1fc;border:1.3px dashed #2463c9"></i>Offloaded</span>
    </div>
    <div class="nf-cc-bar">
      <p class="nf-cc-explain" data-el="explain"></p>
      <button type="button" class="nf-cc-next" data-el="next"></button>
    </div>
  `;

  const svg = root.querySelector<SVGSVGElement>('[data-el="svg"]')!;
  const sub = root.querySelector<HTMLParagraphElement>('[data-el="sub"]')!;
  const explain = root.querySelector<HTMLParagraphElement>('[data-el="explain"]')!;
  const nextBtn = root.querySelector<HTMLButtonElement>('[data-el="next"]')!;

  let current: 'commit' | 'offload' = 'commit';
  function render(step: 'commit' | 'offload'): void {
    current = step;
    const s = STEPS[step];
    sub.textContent = s.sub;
    explain.textContent = s.explain;
    nextBtn.textContent = s.nextLabel;
    svg.innerHTML = s.svg;
    root.querySelectorAll<HTMLButtonElement>('.nf-tab').forEach((b) => {
      const active = b.dataset.step === step;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', String(active));
    });
  }

  root.querySelectorAll<HTMLButtonElement>('.nf-tab').forEach((b) => {
    b.addEventListener('click', () => render(b.dataset.step as 'commit' | 'offload'));
  });
  nextBtn.addEventListener('click', () => render(STEPS[current].nextKey));
  render('commit');
}

/* =========================================================================
 * Figure 7: Waiting Past the Cutoff on Chat (Lazy vs. Nimbus)
 * ========================================================================= */
function mountSlack(root: HTMLElement): void {
  root.classList.add('nf-card');

  const W = 310, H = 228;
  const X0 = 48, X1 = 296, Y0 = 16, Y1 = 190;
  const XMIN = 50, XMAX = 32768, YMAX = 5000;
  const yShare = symlog(10, YMAX);
  const logX = (tok: number) => X0 + (Math.log10(tok / XMIN) / Math.log10(XMAX / XMIN)) * (X1 - X0);
  const logY = (ms: number) => Y1 - 3 - yShare(ms) * (Y1 - 3 - Y0);

  // The paper's chat SLO, and its remote cutoff: the SLO less the provider's P95 TTFT and a 30 ms margin
  const sloMs = (p: number) => 816.6 + 0.086145 * p;
  const cutoffMs = (p: number) => sloMs(p) - (784.3 + 0.036542 * p) - 30;

  function buildPanelSvg(kind: 'lazy' | 'nimbus'): string {
    const cutPts: [number, number][] = [];
    const sloPts: [number, number][] = [];
    for (let i = 0; i <= 28; i++) {
      const tok = XMIN * Math.pow(XMAX / XMIN, i / 28);
      cutPts.push([logX(tok), logY(cutoffMs(tok))]);
      sloPts.push([logX(tok), logY(sloMs(tok))]);
    }
    const cutPath = cutPts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
    const sloPath = sloPts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
    const safeBand = `${sloPath} ${cutPts.slice().reverse().map(([x, y]) => `L${x.toFixed(1)},${y.toFixed(1)}`).join(' ')} Z`;

    const yTicks: [number, string][] = [[0, '0'], [10, '10'], [100, '100'], [1000, '1K']];
    const xTicks: [number, string][] = [[100, '100'], [1000, '1K'], [10000, '10K']];
    const yLines = yTicks
      .map(([v, lbl]) => {
        const y = logY(v).toFixed(1);
        return `<line x1="${X0}" y1="${y}" x2="${X1}" y2="${y}" stroke="#ecece9" />` +
          `<text x="${X0 - 6}" y="${(Number(y) + 3.5).toFixed(1)}" text-anchor="end">${lbl}</text>`;
      })
      .join('');
    const xLines = xTicks
      .map(([v, lbl]) => {
        const x = logX(v).toFixed(1);
        return `<line x1="${x}" y1="${Y0}" x2="${x}" y2="${Y1}" stroke="#ecece9" />` +
          `<text x="${x}" y="${Y1 + 14}" text-anchor="middle">${lbl}</text>`;
      })
      .join('');

    const labelY = logY(1850).toFixed(1);
    const zoneLbl = kind === 'lazy'
      ? `<text x="${X0 + 8}" y="${labelY}" fill="#6b6b76" font-size="9.5" font-weight="600">0 committed past cutoff</text>`
      : `<text x="${X0 + 8}" y="${labelY}" fill="#2463c9" font-size="9.5" font-weight="700">2,447 committed safely</text>`;

    return `
      <svg class="nf-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${kind === 'lazy' ? 'Lazy offloads 2,835 chat requests right at the remote cutoff' : 'Nimbus commits 2,447 chat requests past the remote cutoff and offloads only 1,749'}">
        <rect x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}" rx="5" fill="#ffffff" stroke="#e4e4e7" />
        <path d="${safeBand}" fill="#2463c9" fill-opacity="${kind === 'nimbus' ? '0.075' : '0.035'}" />
        <g font-family="var(--sans)" font-size="10" fill="#6b6b76">${yLines}${xLines}</g>
        <g data-el="dots"></g>
        <path d="${cutPath}" fill="none" stroke="#18181b" stroke-width="1.6" />
        <path d="${sloPath}" fill="none" stroke="#18181b" stroke-width="1.5" stroke-dasharray="4 3.5" />
        ${zoneLbl}
        <text x="${(X0 + X1) / 2}" y="${H - 4}" text-anchor="middle" font-family="var(--sans)" font-size="10.5" font-weight="600" fill="#3f3f46">Prompt length (tokens)</text>
        <text x="12" y="${(Y0 + Y1) / 2}" text-anchor="middle" transform="rotate(-90 12 ${(Y0 + Y1) / 2})" font-family="var(--sans)" font-size="10.5" font-weight="600" fill="#3f3f46">Time held (ms)</text>
      </svg>
    `;
  }

  root.innerHTML = `
    <div class="nf-head">
      <div>
        <h3>Waiting past the remote cutoff on chat</h3>
        <p class="sub">Hold time before dispatch vs. prompt length on a production chat trace. Nimbus safely holds requests inside the shaded window.</p>
      </div>
      <div class="nf-tabs" role="tablist" aria-label="Filter requests">
        <button type="button" role="tab" class="nf-tab active" data-filter="all" aria-selected="true">All requests</button>
        <button type="button" role="tab" class="nf-tab" data-filter="cutoff" aria-selected="false">Cutoff decisions</button>
      </div>
    </div>
    <div class="nf-pause-grid">
      <div class="nf-pause-panel" data-panel="lazy">
        <div class="nf-pause-top">
          <span class="nf-pause-name"><span class="nf-swatch" style="background:var(--amber)"></span>Lazy</span>
          <span class="nf-pause-pill bad">2,835 offloaded</span>
        </div>
        ${buildPanelSvg('lazy')}
      </div>
      <div class="nf-pause-panel" data-panel="nimbus">
        <div class="nf-pause-top">
          <span class="nf-pause-name"><span class="nf-swatch" style="background:var(--crimson)"></span>Nimbus</span>
          <span class="nf-pause-pill good">1,749 offloaded</span>
        </div>
        ${buildPanelSvg('nimbus')}
      </div>
    </div>
    <div class="nf-pause-legend">
      <span><i class="nf-swatch" style="background:#2463c9"></i>Committed past cutoff</span>
      <span><i class="nf-swatch" style="background:#c93b4b"></i>Offloaded</span>
      <span><i class="nf-swatch" style="background:#b4b4bc"></i>Served locally</span>
      <span><i style="width:14px;height:0;border-top:2px solid var(--ink);display:inline-block"></i>Remote cutoff</span>
      <span><i class="nf-swatch-dash"></i>TTFT SLO</span>
    </div>
  `;

  void loadPoints().then(({ slack }) => {
    for (const kind of ['lazy', 'nimbus'] as const) {
      const { local, committed, offloaded } = slack[kind];
      root.querySelector(`[data-panel="${kind}"] [data-el="dots"]`)!.innerHTML =
        dotLayer(local, logX, logY, { color: '#a1a1aa', size: 2.2, opacity: 0.4, background: true }) +
        dotLayer(committed, logX, logY, { color: '#2463c9', size: 2.6, opacity: 0.6 }) +
        dotLayer(offloaded, logX, logY, { color: '#c93b4b', size: 2.8, opacity: 0.8 });
    }
  });

  root.querySelectorAll<HTMLButtonElement>('.nf-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      const onlyCutoff = btn.dataset.filter === 'cutoff';
      root.querySelectorAll<HTMLButtonElement>('.nf-tab').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      root.querySelectorAll<HTMLElement>('.nf-pause-panel').forEach((p) => {
        p.classList.toggle('only-cold', onlyCutoff);
      });
    });
  });
}

/* =========================================================================
 * Figure 2: Inside Eager's Offloads (10x10 Waffle Breakdown)
 * ========================================================================= */
function mountEagerWaffle(root: HTMLElement): void {
  root.classList.add('nf-card');

  const cells: string[] = [];
  for (let i = 0; i < 100; i++) {
    const cat = i < 51 ? 'warm' : i < 90 ? 'cold' : 'needed';
    const delay = (Math.floor(i / 10) * 28 + (i % 10) * 18);
    cells.push(`<div class="nf-waffle-cell ${cat}" style="transition-delay:${delay}ms"></div>`);
  }

  root.innerHTML = `
    <div class="nf-head">
      <div>
        <h3>Inside Eager's offloaded requests</h3>
        <p class="sub">100 tiles = 100% of coding requests Eager sent to the cloud (1× H100). Hover over a row to spotlight each share.</p>
      </div>
    </div>
    <div class="nf-waffle-layout">
      <div class="nf-waffle-grid" data-el="grid" role="img" aria-label="Waffle chart of Eager's offloaded requests: 51% already had a warm prefix in local cache and fit on time, 39% were cold yet still fit locally on time, and only 10% genuinely needed remote offloading.">
        ${cells.join('')}
      </div>
      <div>
        <div class="nf-waffle-hero">
          <b>90%</b>
          <span>could have finished locally on time</span>
        </div>
        <div class="nf-waffle-rows">
          <div class="nf-waffle-row" data-cat="warm" tabindex="0">
            <i class="nf-swatch" style="background:#0f8a5f;flex-shrink:0"></i>
            <strong>51%</strong>
            <span>Already had a <strong>warm prefix</strong> sitting in the local KV cache</span>
          </div>
          <div class="nf-waffle-row" data-cat="cold" tabindex="0">
            <i class="nf-swatch" style="background:#6b9be0;flex-shrink:0"></i>
            <strong>39%</strong>
            <span>Cold prefill, yet still fit within local capacity and TTFT SLO</span>
          </div>
          <div class="nf-waffle-row" data-cat="needed" tabindex="0">
            <i class="nf-swatch" style="background:#a1a1aa;flex-shrink:0"></i>
            <strong>10%</strong>
            <span>Genuinely needed remote offloading</span>
          </div>
        </div>
      </div>
    </div>
  `;

  const grid = root.querySelector<HTMLElement>('[data-el="grid"]')!;
  const rows = root.querySelectorAll<HTMLElement>('.nf-waffle-row');

  const reveal = () => grid.classList.add('is-in');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          requestAnimationFrame(reveal);
          io.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    io.observe(root);
  } else {
    reveal();
  }

  rows.forEach((row) => {
    const cat = row.dataset.cat!;
    const enter = () => {
      grid.dataset.focus = cat;
      rows.forEach((r) => r.classList.toggle('active', r === row));
    };
    const leave = () => {
      delete grid.dataset.focus;
      rows.forEach((r) => r.classList.remove('active'));
    };
    row.addEventListener('mouseenter', enter);
    row.addEventListener('focus', enter);
    row.addEventListener('mouseleave', leave);
    row.addEventListener('blur', leave);
  });
}

export function initNimbusCharts(): void {
  document.querySelectorAll<HTMLElement>('[data-nimbus-chart="pareto"]').forEach(mountPareto);
  document.querySelectorAll<HTMLElement>('[data-nimbus-chart="eager-waffle"]').forEach(mountEagerWaffle);
  document.querySelectorAll<HTMLElement>('[data-nimbus-chart="pauses"]').forEach(mountPauses);
  document.querySelectorAll<HTMLElement>('[data-nimbus-chart="split"]').forEach(mountSplit);
  document.querySelectorAll<HTMLElement>('[data-nimbus-chart="architecture"]').forEach(mountArchitecture);
  document.querySelectorAll<HTMLElement>('[data-nimbus-chart="commitment"]').forEach(mountCommitment);
  document.querySelectorAll<HTMLElement>('[data-nimbus-chart="slack"]').forEach(mountSlack);
  document.querySelectorAll<HTMLElement>('[data-nimbus-chart="goodput"]').forEach(mountGoodput);
}

initNimbusCharts();
