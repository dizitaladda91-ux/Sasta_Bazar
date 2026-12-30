import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Clock,
  DollarSign,
  Eye,
  Globe,
  Monitor,
  MousePointerClick,
  RefreshCw,
  Search,
  ShoppingBag,
  Smartphone,
  TrendingUp,
  UserPlus,
  Users
} from 'lucide-react';

const PERIOD_OPTIONS = [
  { days: 1, label: 'Today (24h)' },
  { days: 7, label: 'Last 7 days' },
  { days: 30, label: 'Last 30 days' },
  { days: 90, label: 'Last 90 days' }
];

function formatDelta(current, previous) {
  const cur = Number(current || 0);
  const prev = Number(previous || 0);
  if (prev === 0 && cur === 0) return null;
  if (prev === 0) return { pct: 100, positive: true };
  const pct = Math.round(((cur - prev) / prev) * 100);
  return { pct: Math.abs(pct), positive: pct >= 0 };
}

function formatEventLabel(eventType) {
  switch (eventType) {
    case 'page_view': return 'Page View';
    case 'product_view': return 'Product View';
    case 'add_to_cart': return 'Add to Cart';
    case 'begin_checkout': return 'Checkout Started';
    case 'purchase': return 'Purchase';
    case 'search': return 'Search';
    case 'lead': return 'Lead / Newsletter';
    case 'account_created': return 'Account Created';
    default: return eventType;
  }
}

export default function AdminAnalyticsPanel({
  analytics,
  periodDays,
  onChangePeriod,
  onRefresh,
  loading
}) {
  const [chartMode, setChartMode] = useState('traffic');

  const trend = useMemo(() => (Array.isArray(analytics?.dailyTrend) ? analytics.dailyTrend : []), [analytics]);
  const maxChartValue = useMemo(() => {
    if (!trend.length) return 1;
    if (chartMode === 'traffic') {
      return Math.max(1, ...trend.map((d) => Math.max(d.pageViews || 0, d.visitors || 0)));
    }
    return Math.max(1, ...trend.map((d) => Math.max(d.revenue || 0, d.cartAdds || 0)));
  }, [trend, chartMode]);

  const funnel = analytics?.funnel || {
    visitors: analytics?.visitors || 0,
    productViews: analytics?.productViews || 0,
    cartAdds: analytics?.cartAdds || 0,
    checkoutsStarted: analytics?.checkoutsStarted || 0,
    purchases: analytics?.purchases || 0
  };
  const funnelMax = Math.max(1, funnel.visitors, funnel.productViews, funnel.cartAdds, funnel.checkoutsStarted, funnel.purchases);

  const realtime = analytics?.realtime || { active5m: 0, active30m: 0, activePages: [], recentEvents: [] };
  const sources = Array.isArray(analytics?.trafficSources) ? analytics.trafficSources : [];
  const campaigns = Array.isArray(analytics?.campaigns) ? analytics.campaigns : [];
  const devices = Array.isArray(analytics?.devices) ? analytics.devices : [];
  const browsers = Array.isArray(analytics?.browsers) ? analytics.browsers : [];
  const topPages = Array.isArray(analytics?.topPages) ? analytics.topPages : [];
  const topProducts = Array.isArray(analytics?.topProducts) ? analytics.topProducts : [];
  const topSearches = Array.isArray(analytics?.topSearches) ? analytics.topSearches : [];

  const kpiCards = [
    {
      label: 'Unique Visitors',
      value: Number(analytics?.visitors || 0).toLocaleString(),
      sub: `${Number(analytics?.sessions || 0).toLocaleString()} sessions`,
      delta: formatDelta(analytics?.visitors, analytics?.prevVisitors),
      icon: Users,
      color: 'text-blue-600'
    },
    {
      label: 'Page Views',
      value: Number(analytics?.pageViews || 0).toLocaleString(),
      sub: `${Number(analytics?.pagesPerSession || 0).toFixed(2)} pages / session`,
      delta: formatDelta(analytics?.pageViews, analytics?.prevPageViews),
      icon: Eye,
      color: 'text-indigo-600'
    },
    {
      label: 'Revenue (Paid)',
      value: `£${Number(analytics?.revenue || 0).toFixed(2)}`,
      sub: `Avg order £${Number(analytics?.avgOrderValue || 0).toFixed(2)}`,
      delta: formatDelta(analytics?.revenue, analytics?.prevRevenue),
      icon: DollarSign,
      color: 'text-emerald-600'
    },
    {
      label: 'Conversion Rate',
      value: `${Number(analytics?.conversionRate || 0).toFixed(2)}%`,
      sub: `${Number(analytics?.purchases || 0)} paid orders`,
      delta: null,
      icon: TrendingUp,
      color: 'text-amber-700'
    },
    {
      label: 'Product Views',
      value: Number(analytics?.productViews || 0).toLocaleString(),
      sub: `${Number(analytics?.cartAdds || 0).toLocaleString()} added to cart`,
      delta: formatDelta(analytics?.productViews, analytics?.prevProductViews),
      icon: ShoppingBag,
      color: 'text-purple-600'
    },
    {
      label: 'Checkouts Started',
      value: Number(analytics?.checkoutsStarted || 0).toLocaleString(),
      sub: `Bounce rate ${Number(analytics?.bounceRate || 0).toFixed(1)}%`,
      delta: null,
      icon: MousePointerClick,
      color: 'text-rose-600'
    },
    {
      label: 'Accounts Created',
      value: Number(analytics?.accountCreations || 0).toLocaleString(),
      sub: `${Number(analytics?.leads || 0)} newsletter / contact leads`,
      delta: null,
      icon: UserPlus,
      color: 'text-teal-600'
    },
    {
      label: 'Site Searches',
      value: Number(analytics?.searches || 0).toLocaleString(),
      sub: `${topSearches.length} unique terms`,
      delta: null,
      icon: Search,
      color: 'text-sky-600'
    }
  ];

  return (
    <section className="space-y-6" aria-label="Website Google-style analytics">
      {/* Toolbar: Title + Date Range Selector + Refresh */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-lg border border-sasta-border shadow-2xs">
        <div>
          <h2 className="font-serif text-xl font-bold text-sasta-navy flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-sasta-gold-dark" />
            <span>Storefront Analytics</span>
          </h2>
          <p className="text-xs text-sasta-muted mt-0.5">
            Real-time traffic, conversion funnel, acquisition sources, devices &amp; top products.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-sasta-border bg-sasta-yellow-cream/40 p-0.5">
            {PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.days}
                type="button"
                onClick={() => onChangePeriod(opt.days)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  periodDays === opt.days
                    ? 'bg-sasta-navy text-white shadow-xs'
                    : 'text-sasta-heading hover:bg-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sasta-border bg-white px-3 py-1.5 text-xs font-semibold text-sasta-heading hover:bg-sasta-yellow-cream/50 disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Realtime Strip + KPI Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Realtime Active Users Card */}
        <div className="lg:col-span-4 bg-sasta-navy text-white p-5 rounded-lg shadow-sm flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sasta-gold">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400" />
              </span>
              Realtime (Last 30 min)
            </span>
            <Activity className="w-4 h-4 text-sasta-gold" />
          </div>

          <div className="grid grid-cols-2 gap-4 border-y border-white/15 py-3">
            <div>
              <div className="text-3xl font-bold">{realtime.active5m}</div>
              <div className="text-[11px] text-white/75">Active in last 5m</div>
            </div>
            <div>
              <div className="text-3xl font-bold">{realtime.active30m}</div>
              <div className="text-[11px] text-white/75">Active in last 30m</div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-white/70">
              Active Pages Now
            </div>
            {realtime.activePages.length > 0 ? (
              <div className="space-y-1 max-h-28 overflow-y-auto pr-1">
                {realtime.activePages.map((p) => (
                  <div key={p.pagePath} className="flex items-center justify-between text-xs bg-white/10 rounded px-2.5 py-1">
                    <span className="truncate max-w-[75%] font-mono text-[11px]">{p.pagePath}</span>
                    <span className="font-bold text-sasta-gold">{p.visitors}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-white/60">No active page views in the last 30 minutes.</p>
            )}
          </div>
        </div>

        {/* 8 KPI Cards */}
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {kpiCards.map(({ label, value, sub, delta, icon: Icon, color }) => (
            <div key={label} className="bg-white p-4 rounded-lg border border-sasta-border shadow-2xs flex flex-col justify-between space-y-2">
              <div className="flex items-center justify-between text-sasta-muted">
                <span className="text-[11px] font-bold uppercase tracking-wide">{label}</span>
                <Icon className={`w-4 h-4 ${color}`} />
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <div className="text-2xl font-bold text-sasta-navy">{value}</div>
                {delta && (
                  <span
                    className={`inline-flex items-center gap-0.5 text-[11px] font-bold px-1.5 py-0.5 rounded ${
                      delta.positive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                    }`}
                  >
                    {delta.positive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                    {delta.pct}%
                  </span>
                )}
              </div>
              <div className="text-[11px] text-sasta-muted">{sub}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Daily Trend Chart + Conversion Funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Daily Trend Chart */}
        <div className="lg:col-span-7 bg-white p-5 rounded-lg border border-sasta-border shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-serif text-base font-bold text-sasta-navy">
                {chartMode === 'traffic' ? 'Daily Traffic Trend' : 'Daily Revenue & Cart Activity'}
              </h3>
              <p className="text-xs text-sasta-muted">
                {chartMode === 'traffic' ? 'Page views (gold) & unique visitors (navy)' : 'Revenue £ (emerald) & cart adds (amber)'}
              </p>
            </div>
            <div className="inline-flex rounded border border-sasta-border p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setChartMode('traffic')}
                className={`px-2.5 py-1 rounded ${chartMode === 'traffic' ? 'bg-sasta-navy text-white' : 'text-sasta-muted'}`}
              >
                Traffic
              </button>
              <button
                type="button"
                onClick={() => setChartMode('sales')}
                className={`px-2.5 py-1 rounded ${chartMode === 'sales' ? 'bg-sasta-navy text-white' : 'text-sasta-muted'}`}
              >
                Revenue &amp; Cart
              </button>
            </div>
          </div>

          <div className="h-52 flex items-end gap-1 pt-4 border-b border-sasta-border/70 overflow-x-auto">
            {trend.map((day) => {
              const primaryVal = chartMode === 'traffic' ? day.pageViews : day.revenue;
              const secondaryVal = chartMode === 'traffic' ? day.visitors : day.cartAdds;
              const h1 = Math.max(4, Math.round((primaryVal / maxChartValue) * 100));
              const h2 = Math.max(4, Math.round((secondaryVal / maxChartValue) * 100));
              return (
                <div
                  key={day.date}
                  title={
                    chartMode === 'traffic'
                      ? `${day.label}: ${day.visitors} visitors, ${day.pageViews} page views`
                      : `${day.label}: £${Number(day.revenue || 0).toFixed(2)} (${day.orders} orders), ${day.cartAdds} cart adds`
                  }
                  className="flex-1 min-w-[14px] h-full flex flex-col items-center justify-end group"
                >
                  <div className="w-full flex items-end justify-center gap-0.5 h-full">
                    <div
                      style={{ height: `${h1}%` }}
                      className={`w-1/2 max-w-[10px] rounded-t transition-opacity group-hover:opacity-80 ${
                        chartMode === 'traffic' ? 'bg-sasta-gold' : 'bg-emerald-500'
                      }`}
                    />
                    <div
                      style={{ height: `${h2}%` }}
                      className={`w-1/2 max-w-[10px] rounded-t transition-opacity group-hover:opacity-80 ${
                        chartMode === 'traffic' ? 'bg-sasta-navy' : 'bg-amber-500'
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          {trend.length > 0 && (
            <div className="flex justify-between text-[10px] text-sasta-muted font-medium">
              <span>{trend[0]?.label}</span>
              <span>{trend[Math.floor(trend.length / 2)]?.label}</span>
              <span>{trend[trend.length - 1]?.label}</span>
            </div>
          )}
        </div>

        {/* E-Commerce Purchase Funnel */}
        <div className="lg:col-span-5 bg-white p-5 rounded-lg border border-sasta-border shadow-2xs space-y-4">
          <div>
            <h3 className="font-serif text-base font-bold text-sasta-navy">Purchase Conversion Funnel</h3>
            <p className="text-xs text-sasta-muted">Customer journey from landing to completed order</p>
          </div>
          <div className="space-y-3">
            {[
              { label: '1. Website Visitors', value: funnel.visitors, color: 'bg-blue-600' },
              { label: '2. Product Views', value: funnel.productViews, color: 'bg-purple-600' },
              { label: '3. Added to Cart', value: funnel.cartAdds, color: 'bg-amber-500' },
              { label: '4. Checkout Started', value: funnel.checkoutsStarted, color: 'bg-orange-500' },
              { label: '5. Orders Purchased', value: funnel.purchases, color: 'bg-emerald-600' }
            ].map((step) => {
              const pct = Math.min(100, Math.round((step.value / funnelMax) * 100));
              const rateFromVisitors = funnel.visitors > 0 ? ((step.value / funnel.visitors) * 100).toFixed(1) : '0.0';
              return (
                <div key={step.label} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-sasta-heading">{step.label}</span>
                    <span className="font-bold text-sasta-navy">
                      {Number(step.value || 0).toLocaleString()} <span className="text-sasta-muted font-normal">({rateFromVisitors}%)</span>
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-neutral-100 rounded-full overflow-hidden">
                    <div className={`h-full ${step.color} rounded-full transition-all duration-500`} style={{ width: `${Math.max(step.value > 0 ? 4 : 0, pct)}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Acquisition (Sources & Campaigns) + Devices & Browsers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Traffic Sources */}
        <div className="lg:col-span-6 bg-white p-5 rounded-lg border border-sasta-border shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-base font-bold text-sasta-navy flex items-center gap-2">
              <Globe className="w-4 h-4 text-sasta-gold-dark" />
              <span>Traffic Sources &amp; Campaigns</span>
            </h3>
          </div>
          {sources.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="border-b border-sasta-border text-sasta-muted uppercase text-[10px]">
                  <tr>
                    <th className="py-2 pr-3">Source / Medium</th>
                    <th className="py-2 px-3 text-right">Visitors</th>
                    <th className="py-2 pl-3 text-right">Page Views</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sasta-border/50">
                  {sources.map((s) => (
                    <tr key={`${s.source}-${s.medium}`}>
                      <td className="py-2 pr-3 font-semibold text-sasta-heading capitalize">
                        {s.source} <span className="text-sasta-muted font-normal">/ {s.medium}</span>
                      </td>
                      <td className="py-2 px-3 text-right font-bold text-sasta-navy">{s.visitors}</td>
                      <td className="py-2 pl-3 text-right text-sasta-muted">{s.pageViews}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs text-sasta-muted">No traffic source data recorded in this period yet.</p>
          )}

          {campaigns.length > 0 && (
            <div className="pt-3 border-t border-sasta-border/60 space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wide text-sasta-muted">Active UTM Campaigns</div>
              <div className="flex flex-wrap gap-2">
                {campaigns.map((c) => (
                  <span key={`${c.campaign}-${c.source}`} className="inline-flex items-center gap-1.5 rounded-full border border-sasta-border bg-sasta-yellow-cream/40 px-3 py-1 text-xs">
                    <span className="font-semibold text-sasta-navy">{c.campaign}</span>
                    <span className="text-sasta-muted">({c.source})</span>
                    <span className="font-bold text-sasta-gold-dark">{c.visitors}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Devices & Browsers */}
        <div className="lg:col-span-6 bg-white p-5 rounded-lg border border-sasta-border shadow-2xs space-y-4">
          <h3 className="font-serif text-base font-bold text-sasta-navy flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-sasta-gold-dark" />
            <span>Devices &amp; Browsers</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wide text-sasta-muted">Device Category</div>
              {devices.length > 0 ? devices.map((d) => (
                <div key={d.device} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-sasta-heading inline-flex items-center gap-1.5">
                      {d.device === 'Desktop' ? <Monitor className="w-3.5 h-3.5 text-sasta-muted" /> : <Smartphone className="w-3.5 h-3.5 text-sasta-muted" />}
                      {d.device}
                    </span>
                    <span className="font-bold text-sasta-navy">{d.percentage}% ({d.visitors})</span>
                  </div>
                  <div className="w-full h-2 bg-neutral-100 rounded-full overflow-hidden">
                    <div className="h-full bg-sasta-navy rounded-full" style={{ width: `${d.percentage}%` }} />
                  </div>
                </div>
              )) : <p className="text-xs text-sasta-muted">No device data yet.</p>}
            </div>

            <div className="space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wide text-sasta-muted">Top Browsers</div>
              {browsers.length > 0 ? browsers.map((b) => (
                <div key={b.browser} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-sasta-heading">{b.browser}</span>
                    <span className="font-bold text-sasta-navy">{b.percentage}% ({b.visitors})</span>
                  </div>
                  <div className="w-full h-2 bg-neutral-100 rounded-full overflow-hidden">
                    <div className="h-full bg-sasta-gold rounded-full" style={{ width: `${b.percentage}%` }} />
                  </div>
                </div>
              )) : <p className="text-xs text-sasta-muted">No browser data yet.</p>}
            </div>
          </div>
        </div>
      </div>

      {/* Top Pages, Top Products, Top Searches & Live Event Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Top Pages */}
        <div className="lg:col-span-4 bg-white p-5 rounded-lg border border-sasta-border shadow-2xs space-y-3">
          <h3 className="font-serif text-base font-bold text-sasta-navy">Top Pages</h3>
          {topPages.length > 0 ? (
            <div className="space-y-2">
              {topPages.map((p) => (
                <div key={p.pagePath} className="flex items-center justify-between text-xs border-b border-sasta-border/40 pb-1.5">
                  <span className="font-mono text-[11px] text-sasta-heading truncate max-w-[70%]">{p.pagePath}</span>
                  <span className="font-bold text-sasta-navy">{p.views} <span className="text-sasta-muted font-normal">({p.visitors})</span></span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-sasta-muted">No page views recorded yet.</p>
          )}
        </div>

        {/* Top Products */}
        <div className="lg:col-span-5 bg-white p-5 rounded-lg border border-sasta-border shadow-2xs space-y-3">
          <h3 className="font-serif text-base font-bold text-sasta-navy">Most Viewed &amp; Carted Products</h3>
          {topProducts.length > 0 ? (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {topProducts.map((prod) => (
                <div key={prod.id} className="flex items-center justify-between gap-2 text-xs border-b border-sasta-border/40 pb-2">
                  <Link to={`/product/${prod.handle}`} target="_blank" className="font-semibold text-sasta-heading hover:text-sasta-gold-dark line-clamp-1">
                    {prod.title}
                  </Link>
                  <div className="shrink-0 flex items-center gap-2 text-[11px]">
                    <span className="px-2 py-0.5 rounded bg-purple-50 text-purple-700 font-semibold">{prod.views} views</span>
                    <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 font-semibold">{prod.cartAdds} cart</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-sasta-muted">No product interactions recorded yet.</p>
          )}
        </div>

        {/* Top Searches + Live Events */}
        <div className="lg:col-span-3 bg-white p-5 rounded-lg border border-sasta-border shadow-2xs space-y-4">
          <div className="space-y-2">
            <h3 className="font-serif text-base font-bold text-sasta-navy">Top Searches</h3>
            {topSearches.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {topSearches.map((s) => (
                  <span key={s.query} className="inline-flex items-center gap-1 rounded bg-sasta-yellow-cream px-2 py-1 text-xs font-medium text-sasta-heading">
                    <span>{s.query}</span>
                    <strong className="text-sasta-navy">({s.count})</strong>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-sasta-muted">No searches recorded yet.</p>
            )}
          </div>

          <div className="pt-3 border-t border-sasta-border/60 space-y-2">
            <h4 className="text-[11px] font-bold uppercase tracking-wide text-sasta-muted flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              <span>Latest Events</span>
            </h4>
            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
              {realtime.recentEvents.slice(0, 8).map((ev, idx) => (
                <div key={`${ev.createdAt}-${idx}`} className="text-[11px] flex items-center justify-between gap-2 text-sasta-body">
                  <span className="truncate">
                    <strong className="text-sasta-navy">{formatEventLabel(ev.eventType)}</strong>
                    {ev.productTitle ? ` · ${ev.productTitle}` : ev.searchQuery ? ` · "${ev.searchQuery}"` : ev.pagePath ? ` · ${ev.pagePath}` : ''}
                  </span>
                  <span className="shrink-0 text-[10px] text-sasta-muted">{ev.deviceType || ''}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
