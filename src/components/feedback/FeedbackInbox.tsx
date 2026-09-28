"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Item = {
  id: string; category: string; message: string | null; email: string | null; status: string; createdAt: string;
  sentiment: number | null; reason: string | null; followUpConsent: boolean; followUpStatus: string;
  usageFrequency: string | null; valueSignal: string | null; source: string; pagePath: string; plan: string | null;
};
type CheckoutReason = { reason: string; count: number; latestAt: string };

const STATUSES = ["new", "reviewed", "planned", "shipped", "declined", "resolved", "closed"] as const;
const STATUS_LABEL: Record<string, string> = { new: "新反馈", reviewed: "已查看", planned: "已规划", shipped: "已上线", declined: "暂不做", resolved: "已解决", closed: "已关闭" };
const CATEGORY_LABEL: Record<string, string> = { transcript_quality: "转录质量", translation_quality: "翻译质量", product_idea: "功能建议", service_request: "服务建议", account_or_billing: "账号与付费", bug: "故障", other: "其他" };
const CHECKOUT_REASON_LABEL: Record<string, string> = { tax_or_total: "税费或总价", payment_method: "缺少付款方式", payment_verification: "支付验证失败", checkout_trust: "不信任结账页", price_or_value: "价格或价值感", not_ready: "暂未准备购买", technical_error: "技术错误", other: "其他原因" };
const FEEDBACK_REASON_LABEL: Record<string, string> = {
  saved_time: "节省时间",
  wrong_words: "词语错误",
  missing_sections: "内容缺失",
  timestamps_off: "时间戳不准",
  wrong_language: "语言识别错误",
  awkward_translation: "译文不自然",
  meaning_changed: "译文改变原意",
  names_or_slang: "名称或俚语错误",
  not_using_enough: "使用频率不足",
  temporary_project_finished: "短期项目已结束",
  missing_feature: "缺少关键功能",
  quality_or_reliability: "质量或稳定性不足",
  price_or_value: "价格或价值感",
  other: "其他原因",
};
const FILTERS = [["all", "全部"], ["new", "新反馈"], ["ideas", "功能建议"], ["services", "服务建议"], ["problems", "问题反馈"]] as const;

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("zh-CN", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(value));
}
function inFilter(item: Item, filter: string) {
  if (filter === "new") return item.status === "new";
  if (filter === "ideas") return item.category === "product_idea";
  if (filter === "services") return item.category === "service_request";
  if (filter === "problems") return !["product_idea", "service_request"].includes(item.category);
  return true;
}

export function FeedbackInbox() {
  const [items, setItems] = useState<Item[]>([]);
  const [checkoutReasons, setCheckoutReasons] = useState<CheckoutReason[]>([]);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [authStatus, setAuthStatus] = useState<number | null>(null);
  const [preview, setPreview] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);

  useEffect(() => {
    const isPreview = new URLSearchParams(window.location.search).get("preview") === "1";
    fetch(`/api/admin/feedback${isPreview ? "?preview=1" : ""}`, { cache: "no-store" })
      .then(async (response) => {
        const body = await response.json() as { items?: Item[]; checkoutReasons?: CheckoutReason[]; error?: string; preview?: boolean };
        if (!response.ok) { setAuthStatus(response.status); throw new Error(body.error || "加载失败"); }
        setItems(body.items ?? []); setCheckoutReasons(body.checkoutReasons ?? []); setPreview(body.preview === true);
      })
      .catch((reason: Error) => setError(reason.message)).finally(() => setLoading(false));
  }, []);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return items.filter((item) => inFilter(item, filter) && (!needle || [item.message, item.email, item.category, item.pagePath, item.reason].some((value) => value?.toLowerCase().includes(needle))));
  }, [filter, items, query]);

  async function updateStatus(id: string, status: string) {
    const previous = items;
    setItems((current) => current.map((item) => item.id === id ? { ...item, status } : item));
    if (preview) return;
    setSavingId(id);
    try {
      const response = await fetch("/api/admin/feedback", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, status }) });
      if (!response.ok) throw new Error("update failed");
    } catch {
      setItems(previous);
      setError("状态更新失败，请重试。");
    } finally {
      setSavingId(null);
    }
  }

  const metrics = [
    [items.filter((item) => item.status === "new").length, "新反馈"],
    [items.filter((item) => item.category === "product_idea").length, "功能建议"],
    [items.filter((item) => item.category === "service_request").length, "服务建议"],
    [items.filter((item) => item.followUpConsent && item.email).length, "可回访"],
  ] as const;

  if (loading) return <main className="min-h-screen bg-canvas px-5 py-16 text-center text-muted">正在读取反馈…</main>;
  if (authStatus) return <main className="min-h-screen bg-canvas px-5 py-16 text-ink"><section className="mx-auto max-w-lg rounded-2xl border border-line bg-surface p-8 text-center"><p className="text-xs font-bold uppercase tracking-[0.18em] text-irislight">Private workspace</p><h1 className="mt-3 text-2xl font-bold">反馈收件箱需要管理员身份</h1><p className="mt-3 text-sm leading-6 text-muted">{error}</p>{authStatus === 401 ? <Link href="/api/auth/login?returnTo=%2Fadmin%2Ffeedback" className="mt-6 inline-flex rounded-lg bg-iris px-5 py-3 text-sm font-semibold text-white hover:bg-irisdeep">使用 Google 登录</Link> : null}</section></main>;

  return <main className="min-h-screen bg-canvas px-4 py-8 text-body sm:px-6 lg:px-8"><div className="mx-auto max-w-6xl">
    <header className="flex flex-col justify-between gap-4 border-b border-line pb-6 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-irislight">ReelTranscript · Private</p><h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink">用户反馈收件箱</h1><p className="mt-2 text-sm text-muted">最近 200 条反馈。页面没有站内入口，不进入 sitemap，也明确禁止索引。</p></div>{preview ? <span className="w-fit rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs text-amber-200">本地示例数据</span> : null}</header>
    <section className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">{metrics.map(([count, label]) => <div key={label} className="rounded-xl border border-line bg-surface p-4"><div className="text-2xl font-extrabold text-ink">{count}</div><div className="mt-1 text-xs text-muted">{label}</div></div>)}</section>
    <section className="mt-6 rounded-2xl border border-line bg-surface p-5"><div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[0.12em] text-irislight">Checkout blockers</p><h2 className="mt-1 text-xl font-extrabold text-ink">放弃支付原因</h2></div><p className="text-xs text-muted">仅展示用户主动选择的枚举原因，不含支付资料。</p></div><div className="mt-4 flex flex-wrap gap-2">{checkoutReasons.length > 0 ? checkoutReasons.map((item) => <span key={item.reason} className="rounded-full border border-line bg-canvas px-3 py-1.5 text-sm text-body">{CHECKOUT_REASON_LABEL[item.reason] ?? item.reason} · {item.count}</span>) : <span className="text-sm text-muted">尚未收到原因反馈。</span>}</div></section>
    <div className="mt-6 flex flex-col gap-3 rounded-xl border border-line bg-surface p-3 lg:flex-row lg:items-center lg:justify-between"><div className="flex flex-wrap gap-2">{FILTERS.map(([value, label]) => <button key={value} type="button" onClick={() => setFilter(value)} className={`rounded-lg px-3 py-2 text-sm font-medium ${filter === value ? "bg-iris text-white" : "text-muted hover:bg-linesub hover:text-ink"}`}>{label}</button>)}</div><label className="sr-only" htmlFor="feedback-search">搜索反馈</label><input id="feedback-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索内容、邮箱或页面…" className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-body outline-none placeholder:text-faint focus:border-iris lg:max-w-xs" /></div>
    {error && !authStatus ? <p className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200" role="alert">{error}</p> : null}
    <section className="mt-5 space-y-3">{visible.map((item) => <article key={item.id} className="rounded-2xl border border-line bg-surface p-5 shadow-featured">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start"><div className="flex flex-wrap items-center gap-2 text-xs"><span className="rounded-full bg-iris/15 px-2.5 py-1 font-semibold text-irislight">{CATEGORY_LABEL[item.category] ?? item.category}</span>{item.usageFrequency ? <span className="rounded-full bg-linesub px-2.5 py-1">频率 · {item.usageFrequency}</span> : null}{item.valueSignal ? <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-emerald-300">价值 · {item.valueSignal}</span> : null}{item.followUpConsent && item.email ? <a href={`mailto:${item.email}`} className="rounded-full bg-violet-500/10 px-2.5 py-1 text-violet-300">可回访 · {item.email}</a> : null}</div><select aria-label="反馈状态" disabled={savingId === item.id} value={item.status} onChange={(event) => void updateStatus(item.id, event.target.value)} className="rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-body outline-none focus:border-iris">{STATUSES.map((status) => <option key={status} value={status}>{STATUS_LABEL[status]}</option>)}</select></div>
      <p className="mt-4 whitespace-pre-wrap text-[15px] leading-7 text-ink">{item.message || "（无文字说明）"}</p><div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 border-t border-linesub pt-3 text-xs text-muted"><span>{dateLabel(item.createdAt)}</span><span>{item.pagePath || "未知页面"}</span><span>{item.source}</span>{item.plan ? <span>{item.plan}</span> : null}{item.reason ? <span>原因 · {FEEDBACK_REASON_LABEL[item.reason] ?? item.reason}</span> : null}</div>
    </article>)}{!visible.length ? <div className="rounded-2xl border border-dashed border-line py-16 text-center text-sm text-muted">当前筛选下没有反馈。</div> : null}</section>
  </div></main>;
}
