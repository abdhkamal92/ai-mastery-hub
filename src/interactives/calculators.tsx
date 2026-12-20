import { useMemo } from 'react';
import { useWidgetState } from './widgetState';
import { Frame, NumField, Slider, Stat, LineChart } from './ui';
import { costPerRequest, estimateTokens, fmtUsd, latencySeconds, monthlyCost, type PriceCard, type Workload } from '../lib/tokens';

const PRICING_LINKS = [
  { label: 'Anthropic pricing', url: 'https://www.anthropic.com/pricing' },
  { label: 'OpenAI API pricing', url: 'https://openai.com/api/pricing/' },
  { label: 'Gemini API pricing', url: 'https://ai.google.dev/gemini-api/docs/pricing' },
];

function PriceInputs({ p, set }: { p: PriceCard; set: (p: PriceCard) => void }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      <NumField label="Input $/M tok" value={p.inputPerM} onChange={(v) => set({ ...p, inputPerM: v })} />
      <NumField label="Output $/M tok" value={p.outputPerM} onChange={(v) => set({ ...p, outputPerM: v })} />
      <NumField label="Cached in $/M" value={p.cachedInputPerM ?? 0} onChange={(v) => set({ ...p, cachedInputPerM: v })} />
    </div>
  );
}

function PricingNote() {
  return (
    <span>
      Default prices are placeholders for the maths, not current list prices. Copy real numbers from{' '}
      {PRICING_LINKS.map((l, i) => (
        <span key={l.url}>
          <a className="underline" href={l.url} target="_blank" rel="noopener noreferrer">{l.label}</a>
          {i < PRICING_LINKS.length - 1 ? ', ' : '.'}
        </span>
      ))}{' '}
      Token counts are estimates (≈4 characters per token for English).
    </span>
  );
}

export function TokenCost() {
  const [text, setText] = useWidgetState('text', 'Paste a real document here (a design review, a lecture, a paper abstract) to see its token count and what it costs to process.');
  const [p, setP] = useWidgetState<PriceCard>('p', { label: 'Custom', inputPerM: 3, outputPerM: 15, cachedInputPerM: 0.3 });
  const [outRatio, setOutRatio] = useWidgetState('outRatio', 0.25);
  const [perDay, setPerDay] = useWidgetState('perDay', 20);
  const tokens = estimateTokens(text);
  const w: Workload = { requestsPerDay: perDay, inputTokens: tokens, outputTokens: Math.round(tokens * outRatio), cachedShare: 0, batchDiscount: 0, batchShare: 0 };
  return (
    <Frame title="Token and cost counter" kind="Calculator" note={undefined}>
      <label className="label" htmlFor="tc-text">Your text</label>
      <textarea id="tc-text" className="input h-28 font-mono text-xs" value={text} onChange={(e) => setText(e.target.value)} />
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="space-y-3">
          <PriceInputs p={p} set={setP} />
          <Slider label="Output length as share of input" value={outRatio} min={0.05} max={2} step={0.05} onChange={setOutRatio} fmt={(v) => `${Math.round(v * 100)}%`} />
          <Slider label="Times per day" value={perDay} min={1} max={500} onChange={setPerDay} />
        </div>
        <div className="grid grid-cols-2 content-start gap-2">
          <Stat label="Input tokens" value={tokens.toLocaleString()} sub={`${text.length.toLocaleString()} characters`} />
          <Stat label="Output tokens" value={w.outputTokens.toLocaleString()} />
          <Stat label="Cost per call" value={fmtUsd(costPerRequest(p, w))} />
          <Stat label="Cost per month" value={fmtUsd(monthlyCost(p, w))} sub="30 days" />
        </div>
      </div>
      <p className="mt-3 text-xs text-slate-500 dark:text-slate-400"><PricingNote /></p>
    </Frame>
  );
}

export function CostLatency() {
  const [req, setReq] = useWidgetState('req', 5000);
  const [inTok, setInTok] = useWidgetState('inTok', 6000);
  const [outTok, setOutTok] = useWidgetState('outTok', 500);
  const [big, setBig] = useWidgetState<PriceCard>('big', { label: 'Large model', inputPerM: 3, outputPerM: 15, cachedInputPerM: 0.3 });
  const [small, setSmall] = useWidgetState<PriceCard>('small', { label: 'Small model', inputPerM: 0.25, outputPerM: 1.25, cachedInputPerM: 0.03 });
  const [route, setRoute] = useWidgetState('route', 0.6);
  const [cache, setCache] = useWidgetState('cache', 0.7);
  const [batch, setBatch] = useWidgetState('batch', 0.2);
  const [discount, setDiscount] = useWidgetState('discount', 0.5);
  const base: Workload = { requestsPerDay: req, inputTokens: inTok, outputTokens: outTok, cachedShare: 0, batchDiscount: 0, batchShare: 0 };
  const opt: Workload = { ...base, cachedShare: cache, batchDiscount: discount, batchShare: batch };
  const baseline = monthlyCost(big, base);
  const optimized = (1 - route) * monthlyCost(big, opt) + route * monthlyCost(small, opt);
  const latBig = latencySeconds(900, outTok, 60);
  const latSmall = latencySeconds(350, outTok, 160);
  const latOpt = (1 - route) * latBig + route * latSmall;
  const xs = Array.from({ length: 11 }, (_, i) => i / 10);
  return (
    <Frame title="Cost and latency optimiser" kind="Calculator" note="Latency assumptions: large model 900 ms to first token and 60 tok/s; small model 350 ms and 160 tok/s. Illustrative; measure your own. Batch work is asynchronous, so it saves money, not latency.">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <NumField label="Requests/day" value={req} onChange={setReq} />
            <NumField label="Input tok/req" value={inTok} onChange={setInTok} />
            <NumField label="Output tok/req" value={outTok} onChange={setOutTok} />
          </div>
          <div><div className="label">Large model prices</div><PriceInputs p={big} set={setBig} /></div>
          <div><div className="label">Small model prices</div><PriceInputs p={small} set={setSmall} /></div>
        </div>
        <div className="space-y-3">
          <Slider label="Routed to small model" value={route} min={0} max={1} step={0.05} onChange={setRoute} fmt={(v) => `${Math.round(v * 100)}%`} />
          <Slider label="Input served from prompt cache" value={cache} min={0} max={0.95} step={0.05} onChange={setCache} fmt={(v) => `${Math.round(v * 100)}%`} />
          <Slider label="Requests sent via batch API" value={batch} min={0} max={1} step={0.05} onChange={setBatch} fmt={(v) => `${Math.round(v * 100)}%`} />
          <Slider label="Batch discount" value={discount} min={0} max={0.9} step={0.05} onChange={setDiscount} fmt={(v) => `${Math.round(v * 100)}%`} />
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Baseline / month" value={fmtUsd(baseline)} sub="all large, no cache" />
            <Stat label="Optimised / month" value={fmtUsd(optimized)} sub={`${baseline ? Math.round((1 - optimized / baseline) * 100) : 0}% saved`} />
            <Stat label="Avg latency before" value={`${latBig.toFixed(1)} s`} />
            <Stat label="Avg latency after" value={`${latOpt.toFixed(1)} s`} />
          </div>
        </div>
      </div>
      <div className="mt-4">
        <LineChart
          xs={xs.map((x) => x * 100)}
          xLabel="% routed to small model"
          yLabel="USD / month"
          marker={route * 100}
          series={[{ name: 'Optimised cost', color: '#4f46e5', ys: xs.map((r) => (1 - r) * monthlyCost(big, opt) + r * monthlyCost(small, opt)) }]}
        />
      </div>
    </Frame>
  );
}

export function SubscriptionValue() {
  const [currency, setCurrency] = useWidgetState('currency', 'USD');
  const [rate, setRate] = useWidgetState('rate', 40);
  const [rows, setRows] = useWidgetState('rows', [
    { name: 'Claude', cost: 20, hours: 3 },
    { name: 'ChatGPT', cost: 20, hours: 2 },
    { name: 'Gemini', cost: 20, hours: 1 },
    { name: 'M365 Copilot', cost: 0, hours: 1 },
  ]);
  const total = rows.reduce((a, r) => a + r.cost, 0);
  const value = rows.reduce((a, r) => a + r.hours * 4.33 * rate, 0);
  return (
    <Frame title="Subscription value check" kind="Calculator" note="Enter what you actually pay and hours actually saved per week (be honest; log a week first). M365 Copilot may be paid by your employer, so enter 0 if so.">
      <div className="mb-3 grid grid-cols-2 gap-2 md:w-1/2">
        <div>
          <label className="label" htmlFor="sv-cur">Currency</label>
          <input id="sv-cur" className="input" value={currency} onChange={(e) => setCurrency(e.target.value)} />
        </div>
        <NumField label={`Your hourly value (${currency})`} value={rate} onChange={setRate} />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-slate-500"><th className="py-1">Tool</th><th>Monthly cost</th><th>Hours saved / week</th><th>Monthly value</th><th>Return</th></tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const v = r.hours * 4.33 * rate;
              return (
                <tr key={i} className="border-t border-slate-100 dark:border-slate-800">
                  <td className="py-1.5 pr-2"><input aria-label="Tool name" className="input" value={r.name} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} /></td>
                  <td className="pr-2"><input aria-label={`${r.name} monthly cost`} type="number" className="input" value={r.cost} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, cost: Number(e.target.value) } : x)))} /></td>
                  <td className="pr-2"><input aria-label={`${r.name} hours saved`} type="number" step="0.5" className="input" value={r.hours} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, hours: Number(e.target.value) } : x)))} /></td>
                  <td className="font-mono text-xs">{Math.round(v).toLocaleString()} {currency}</td>
                  <td className="font-mono text-xs">{r.cost ? `${(v / r.cost).toFixed(1)}×` : '∞'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <Stat label="Total cost" value={`${total.toLocaleString()} ${currency}`} />
        <Stat label="Value of time saved" value={`${Math.round(value).toLocaleString()} ${currency}`} />
        <Stat label="Weakest tool" value={rows.filter((r) => r.cost > 0).sort((a, b) => a.hours / a.cost - b.hours / b.cost)[0]?.name ?? '-'} sub="lowest hours per unit cost" />
      </div>
      <p className="mt-3 text-xs text-slate-600 dark:text-slate-400">Decision rule: if two paid tools do the same job for you, keep the one with the higher return and cancel the other for a month. If you do not miss it, the overlap was real.</p>
    </Frame>
  );
}

export function UnitEconomics() {
  const [price, setPrice] = useWidgetState('price', 20);
  const [req, setReq] = useWidgetState('req', 300);
  const [inTok, setInTok] = useWidgetState('inTok', 4000);
  const [outTok, setOutTok] = useWidgetState('outTok', 600);
  const [pIn, setPIn] = useWidgetState('pIn', 3);
  const [pOut, setPOut] = useWidgetState('pOut', 15);
  const [infra, setInfra] = useWidgetState('infra', 1.5);
  const [fees, setFees] = useWidgetState('fees', 0.08);
  const ai = useMemo(() => (req * (inTok * pIn + outTok * pOut)) / 1e6, [req, inTok, outTok, pIn, pOut]);
  const cogs = ai + infra + price * fees;
  const margin = price ? (price - cogs) / price : 0;
  const xs = Array.from({ length: 11 }, (_, i) => i * 100);
  return (
    <Frame title="AI feature unit economics" kind="Calculator" note="Per paying user per month. Prices are placeholders: use your provider's current rates. Heavy users dominate cost, so also run this at your 90th-percentile usage.">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="grid grid-cols-2 gap-2">
          <NumField label="Price / user / month ($)" value={price} onChange={setPrice} />
          <NumField label="AI requests / user / month" value={req} onChange={setReq} />
          <NumField label="Input tokens / request" value={inTok} onChange={setInTok} />
          <NumField label="Output tokens / request" value={outTok} onChange={setOutTok} />
          <NumField label="Input $/M tokens" value={pIn} onChange={setPIn} />
          <NumField label="Output $/M tokens" value={pOut} onChange={setPOut} />
          <NumField label="Other infra / user ($)" value={infra} onChange={setInfra} />
          <NumField label="Payment + store fees (share)" value={fees} onChange={setFees} />
        </div>
        <div className="grid grid-cols-2 content-start gap-2">
          <Stat label="AI cost / user" value={fmtUsd(ai)} />
          <Stat label="Total COGS / user" value={fmtUsd(cogs)} />
          <Stat label="Gross margin" value={`${Math.round(margin * 100)}%`} sub={margin < 0.6 ? 'below typical SaaS (70-80%)' : 'healthy'} />
          <Stat label="Break-even requests" value={pIn || pOut ? Math.max(0, Math.floor(((price * (1 - fees) - infra) * 1e6) / (inTok * pIn + outTok * pOut))).toLocaleString() : '∞'} sub="per user per month" />
        </div>
      </div>
      <LineChart xs={xs} xLabel="requests per user per month" yLabel="gross margin %" yMax={100}
        series={[{ name: 'margin', color: '#4f46e5', ys: xs.map((r) => Math.max(0, price ? ((price - ((r * (inTok * pIn + outTok * pOut)) / 1e6 + infra + price * fees)) / price) * 100 : 0)) }]}
        marker={Math.min(1000, req)} />
    </Frame>
  );
}
