from pathlib import Path

import nbformat as nbf


HERE = Path(__file__).resolve().parent
OUTPUT = HERE / "ReelTranscript-pricing-unit-economics-2026-07-25.ipynb"


def code(source: str):
    return nbf.v4.new_code_cell(source.strip())


def markdown(source: str):
    return nbf.v4.new_markdown_cell(source.strip())


notebook = nbf.v4.new_notebook()
notebook["metadata"] = {
    "kernelspec": {
        "display_name": "Python 3",
        "language": "python",
        "name": "python3",
    },
    "language_info": {
        "name": "python",
        "version": "3.12",
    },
}

notebook["cells"] = [
    markdown(
        """
# ReelTranscript 定价、单位经济与 12 个月情景模型

**快照日期：2026-07-25**

**模型性质：情景规划，不是基于历史转化率的预测。**

## tl;dr

- 当前 **$8/月** 可以继续用于验证付费意愿；**$49/年** 在重度使用下偏低。
- 最大风险不是 ASR 单价，而是现有 Pro 的“300 次/月、单次最长 60 分钟”没有月度分钟总上限。
- 建议公开上线时采用 **$8/月、$59/年、300 次且 900 分钟/月（先到者为准）**，单条仍可保留 60 分钟。
- RapidAPI 当前 Basic 仅 100 次/月，只适合测试；公开推广前至少升级到 Pro（$2/月、6,000 次）。
- 生产库目前没有真实付费订单，因此下方 12 个月数字必须按 Low / Base / Upside 三种假设阅读。
"""
    ),
    markdown(
        """
## Context & Methods

### 数据来源

1. 产品代码：`src/lib/site.ts`、`src/server/usage.ts`、`wrangler.jsonc`
2. Aliyun Model Studio Fun-ASR 国际站价格：0.00026 CNY/秒
3. Creem：3.9% + $0.40 / 笔
4. Cloudflare Workers：Paid 计划最低 $5/月；R2/D1 在启动规模按套餐内额度计
5. RapidAPI 账户页：Basic $0/100 次；Pro $2/6,000；Ultra $5/22,000；Mega $10/60,000
6. 生产 D1 仅做聚合查询：当前 0 个 active subscriptions、0 个 orders

### 计算边界

- 不含创始人工资、投放、客服、税务和退款实际损失；另用 3% 收入准备金作为保守缓冲。
- Script Analysis 当前是本地规则引擎，不产生额外 LLM API 成本。
- TikWM 是免费主解析器，RapidAPI 是后备解析器。模型假设 35% 的任务需要后备解析，并另做 100% 后备压力测试。
- 汇率用 1 USD = 6.78 CNY 的快照假设；汇率变动对总成本影响很小。
"""
    ),
    code(
        """
from math import isfinite
from IPython.display import display, Markdown

AS_OF = "2026-07-25"
FX_CNY_PER_USD = 6.78
ASR_CNY_PER_SECOND = 0.00026
ASR_USD_PER_MINUTE = ASR_CNY_PER_SECOND * 60 / FX_CNY_PER_USD

CREEM_RATE = 0.039
CREEM_FIXED_USD = 0.40
REFUND_RESERVE_RATE = 0.03

CLOUDFLARE_FIXED_USD = 5.00
DOMAIN_ANNUAL_ASSUMPTION_USD = 11.00
DOMAIN_MONTHLY_USD = DOMAIN_ANNUAL_ASSUMPTION_USD / 12

MONTHLY_PRICE = 8.00
CURRENT_ANNUAL_PRICE = 49.00
RECOMMENDED_ANNUAL_PRICE = 59.00
MONTHLY_BILLING_SHARE = 0.60
ANNUAL_BILLING_SHARE = 0.40

PRO_JOB_LIMIT = 300
PRO_ITEM_MAX_MINUTES = 60
RECOMMENDED_MONTHLY_MINUTES = 900
RESOLVER_FALLBACK_RATE = 0.35

def creem_net(transaction_price):
    return transaction_price * (1 - CREEM_RATE) - CREEM_FIXED_USD

def blended_monthly_values(annual_price):
    gross = (
        MONTHLY_BILLING_SHARE * MONTHLY_PRICE
        + ANNUAL_BILLING_SHARE * annual_price / 12
    )
    net = (
        MONTHLY_BILLING_SHARE * creem_net(MONTHLY_PRICE)
        + ANNUAL_BILLING_SHARE * creem_net(annual_price) / 12
    )
    recognized_after_reserve = net * (1 - REFUND_RESERVE_RATE)
    return {
        "gross": gross,
        "net_after_creem": net,
        "recognized_after_reserve": recognized_after_reserve,
    }

CURRENT_BLEND = blended_monthly_values(CURRENT_ANNUAL_PRICE)
RECOMMENDED_BLEND = blended_monthly_values(RECOMMENDED_ANNUAL_PRICE)

def rapid_plan(resolver_requests):
    requests = max(float(resolver_requests), 0)
    pro_cost = 2 + max(requests - 6000, 0) * 0.003
    ultra_cost = 5 + max(requests - 22000, 0) * 0.001
    mega_cost = 10 + max(requests - 60000, 0) * 0.001
    candidates = [
        ("Pro", pro_cost, 6000, 0.003),
        ("Ultra", ultra_cost, 22000, 0.001),
        ("Mega", mega_cost, 60000, 0.001),
    ]
    return min(candidates, key=lambda row: row[1])

def markdown_table(rows, columns):
    header = "| " + " | ".join(columns) + " |"
    separator = "| " + " | ".join(["---"] * len(columns)) + " |"
    body = [
        "| " + " | ".join(str(row[column]) for column in columns) + " |"
        for row in rows
    ]
    return "\\n".join([header, separator, *body])

display(Markdown(
    f"ASR 单价：**${ASR_USD_PER_MINUTE:.6f}/分钟**；"
    f"$8 月付扣 Creem 后：**${creem_net(MONTHLY_PRICE):.3f}**；"
    f"$49 年付按月确认：**${creem_net(CURRENT_ANNUAL_PRICE)/12:.3f}**；"
    f"$59 年付按月确认：**${creem_net(RECOMMENDED_ANNUAL_PRICE)/12:.3f}**。"
))
"""
    ),
    markdown(
        """
## Data

### 当前产品与生产基线
"""
    ),
    code(
        """
baseline_rows = [
    {"指标": "Free", "当前值": "3 次/日；单条 ≤5 分钟"},
    {"指标": "Pro", "当前值": "300 次/月；单条 ≤60 分钟"},
    {"指标": "价格", "当前值": "$8/月；$49/年"},
    {"指标": "RapidAPI", "当前值": "Basic；100 次/月硬上限"},
    {"指标": "生产 active subscriptions", "当前值": "0"},
    {"指标": "生产 orders", "当前值": "0"},
    {"指标": "近 30 天 Free 成功任务", "当前值": "3"},
    {"指标": "本月 Pro 成功任务", "当前值": "8（测试/管理员）"},
]
display(Markdown(markdown_table(baseline_rows, ["指标", "当前值"])))
"""
    ),
    markdown(
        """
### 竞品价格快照

竞品能力口径并不完全一致：TokScript 以原生字幕优先，边际成本低于“下载音频 + ASR”的 ReelTranscript；因此只能用于价格带判断，不能直接套用“无限量”。
"""
    ),
    code(
        """
competitor_rows = [
    {"产品": "ReelTranscript（当前）", "月付": "$8", "年付": "$49", "额度/定位": "300 次/月；转录+结构分析+Library+Batch"},
    {"产品": "TokScript", "月付": "$10", "年付": "$39", "额度/定位": "Unlimited；原生字幕优先"},
    {"产品": "TokTranscript Pro", "月付": "$6.9", "年付": "$55", "额度/定位": "约 50 transcripts"},
    {"产品": "TokTranscript Max", "月付": "$19.8", "年付": "$168", "额度/定位": "约 250 transcripts"},
    {"产品": "HookSight", "月付": "$19", "年付": "未核实", "额度/定位": "3 次/日免费；Whisper"},
    {"产品": "ManyScripts", "月付": "from $10", "年付": "未核实", "额度/定位": "脚本/转录工作流"},
]
display(Markdown(markdown_table(competitor_rows, ["产品", "月付", "年付", "额度/定位"])))
"""
    ),
    markdown(
        """
## Results

### 1. 单个 Pro 用户把 300 次额度用满时

为避免把 RapidAPI 固定订阅费重复分摊到每个用户，这里只计后备解析的边际 overage 价格（$0.003/次），并采用 35% 后备率。平台固定费在整体情景模型中单独计算。
"""
    ),
    code(
        """
def quota_stress(annual_price, avg_minutes, fallback_rate=RESOLVER_FALLBACK_RATE):
    monthly_net = creem_net(MONTHLY_PRICE) * (1 - REFUND_RESERVE_RATE)
    annual_net = creem_net(annual_price) / 12 * (1 - REFUND_RESERVE_RATE)
    asr_cost = PRO_JOB_LIMIT * avg_minutes * ASR_USD_PER_MINUTE
    resolver_cost = PRO_JOB_LIMIT * fallback_rate * 0.003
    variable_cost = asr_cost + resolver_cost
    return {
        "avg_minutes": avg_minutes,
        "asr_cost": asr_cost,
        "resolver_cost": resolver_cost,
        "monthly_contribution": monthly_net - variable_cost,
        "monthly_margin": (monthly_net - variable_cost) / monthly_net,
        "annual_contribution": annual_net - variable_cost,
        "annual_margin": (annual_net - variable_cost) / annual_net,
    }

stress_rows_raw = [quota_stress(CURRENT_ANNUAL_PRICE, minutes) for minutes in (1.5, 3, 5, 10, 60)]
stress_rows = [
    {
        "平均时长": f"{row['avg_minutes']:g} min",
        "ASR 成本": f"${row['asr_cost']:.2f}",
        "后备解析": f"${row['resolver_cost']:.2f}",
        "$8 月付贡献率": f"{row['monthly_margin']:.1%}",
        "$49 年付贡献率": f"{row['annual_margin']:.1%}",
    }
    for row in stress_rows_raw
]
display(Markdown(markdown_table(
    stress_rows,
    ["平均时长", "ASR 成本", "后备解析", "$8 月付贡献率", "$49 年付贡献率"],
)))
"""
    ),
    code(
        """
def quota_cap_economics(annual_price, monthly_minutes, fallback_rate=RESOLVER_FALLBACK_RATE):
    monthly_net = creem_net(MONTHLY_PRICE) * (1 - REFUND_RESERVE_RATE)
    annual_net = creem_net(annual_price) / 12 * (1 - REFUND_RESERVE_RATE)
    asr_cost = monthly_minutes * ASR_USD_PER_MINUTE
    resolver_cost = PRO_JOB_LIMIT * fallback_rate * 0.003
    variable_cost = asr_cost + resolver_cost
    return {
        "annual_price": annual_price,
        "minutes": monthly_minutes,
        "variable_cost": variable_cost,
        "monthly_margin": (monthly_net - variable_cost) / monthly_net,
        "annual_margin": (annual_net - variable_cost) / annual_net,
    }

cap_options_raw = [
    quota_cap_economics(49, 900),
    quota_cap_economics(49, 1200),
    quota_cap_economics(59, 900),
    quota_cap_economics(59, 1200),
    quota_cap_economics(69, 1200),
]
cap_options = [
    {
        "年价": f"${row['annual_price']}",
        "月分钟上限": row["minutes"],
        "满额变动成本": f"${row['variable_cost']:.2f}",
        "$8 月付贡献率": f"{row['monthly_margin']:.1%}",
        "年付贡献率": f"{row['annual_margin']:.1%}",
    }
    for row in cap_options_raw
]
display(Markdown(markdown_table(
    cap_options,
    ["年价", "月分钟上限", "满额变动成本", "$8 月付贡献率", "年付贡献率"],
)))
"""
    ),
    markdown(
        """
**解释：** 在 300 次全部用完的前提下，当前 $49 年付只有当平均视频约 3 分钟以内才相对安全；若用户平均 5–10 分钟，年付用户会接近零贡献甚至亏损。

**建议：** 标准版改为 $8/月、$59/年，同时增加 900 分钟/月总上限；这保留“300 次”的短视频卖点，也把重度用户的变动成本封顶。
"""
    ),
    markdown(
        """
### 2. 12 个月 Low / Base / Upside 情景

三个情景只改变流量、转化、流失和实际用量假设；均使用建议价格 $8/月、$59/年，月付/年付订单占比 60%/40%，并按真实解析链假设 35% 任务调用 RapidAPI 后备。
"""
    ),
    code(
        """
SCENARIOS = {
    "Low": {
        "visitors_m1": 200,
        "visitors_m12": 2000,
        "tool_start_rate": 0.08,
        "visitor_to_new_paid": 0.0015,
        "monthly_churn": 0.12,
        "free_jobs_per_submitter": 1.3,
        "paid_jobs_per_sub": 30,
        "free_avg_minutes": 1.2,
        "paid_avg_minutes": 2.0,
    },
    "Base": {
        "visitors_m1": 500,
        "visitors_m12": 8000,
        "tool_start_rate": 0.12,
        "visitor_to_new_paid": 0.0035,
        "monthly_churn": 0.08,
        "free_jobs_per_submitter": 1.4,
        "paid_jobs_per_sub": 50,
        "free_avg_minutes": 1.5,
        "paid_avg_minutes": 2.5,
    },
    "Upside": {
        "visitors_m1": 1000,
        "visitors_m12": 20000,
        "tool_start_rate": 0.15,
        "visitor_to_new_paid": 0.006,
        "monthly_churn": 0.06,
        "free_jobs_per_submitter": 1.6,
        "paid_jobs_per_sub": 75,
        "free_avg_minutes": 1.8,
        "paid_avg_minutes": 3.0,
    },
}

def run_scenario(name, assumptions, annual_price=RECOMMENDED_ANNUAL_PRICE):
    blend = blended_monthly_values(annual_price)
    active_subs = 0.0
    rows = []
    ratio = assumptions["visitors_m12"] / assumptions["visitors_m1"]
    for month in range(1, 13):
        visitors = assumptions["visitors_m1"] * ratio ** ((month - 1) / 11)
        new_paid = visitors * assumptions["visitor_to_new_paid"]
        active_subs = active_subs * (1 - assumptions["monthly_churn"]) + new_paid
        free_jobs = (
            visitors
            * assumptions["tool_start_rate"]
            * assumptions["free_jobs_per_submitter"]
        )
        paid_jobs = active_subs * assumptions["paid_jobs_per_sub"]
        total_jobs = free_jobs + paid_jobs
        minutes = (
            free_jobs * assumptions["free_avg_minutes"]
            + paid_jobs * assumptions["paid_avg_minutes"]
        )
        resolver_requests = total_jobs * RESOLVER_FALLBACK_RATE
        rapid_name, rapid_cost, rapid_included, rapid_overage = rapid_plan(resolver_requests)
        gross_mrr = active_subs * blend["gross"]
        revenue_after_creem = active_subs * blend["net_after_creem"]
        recognized_revenue = active_subs * blend["recognized_after_reserve"]
        asr_cost = minutes * ASR_USD_PER_MINUTE
        platform_cost = (
            asr_cost
            + rapid_cost
            + CLOUDFLARE_FIXED_USD
            + DOMAIN_MONTHLY_USD
        )
        contribution = recognized_revenue - platform_cost
        margin = contribution / recognized_revenue if recognized_revenue else None
        rows.append({
            "scenario": name,
            "month": month,
            "visitors": visitors,
            "new_paid": new_paid,
            "active_subs": active_subs,
            "free_jobs": free_jobs,
            "paid_jobs": paid_jobs,
            "total_jobs": total_jobs,
            "minutes": minutes,
            "resolver_requests": resolver_requests,
            "rapid_tier": rapid_name,
            "rapid_cost": rapid_cost,
            "gross_mrr": gross_mrr,
            "revenue_after_creem": revenue_after_creem,
            "recognized_revenue": recognized_revenue,
            "asr_cost": asr_cost,
            "platform_cost": platform_cost,
            "contribution": contribution,
            "margin": margin,
        })
    return rows

forecast_rows = {
    name: run_scenario(name, assumptions)
    for name, assumptions in SCENARIOS.items()
}

month12_rows = []
annual_rows = []
for name, rows in forecast_rows.items():
    last = rows[-1]
    month12_rows.append({
        "情景": name,
        "月访客": f"{last['visitors']:,.0f}",
        "活跃付费": f"{last['active_subs']:.1f}",
        "标价 MRR": f"${last['gross_mrr']:,.0f}",
        "净确认收入": f"${last['recognized_revenue']:,.0f}",
        "任务": f"{last['total_jobs']:,.0f}",
        "ASR 成本": f"${last['asr_cost']:,.2f}",
        "Rapid": f"{last['rapid_tier']} ${last['rapid_cost']:.2f}",
        "平台贡献": f"${last['contribution']:,.0f}",
        "贡献率": f"{last['margin']:.1%}" if last["margin"] is not None else "n/a",
    })
    annual_rows.append({
        "情景": name,
        "12月累计标价收入": f"${sum(row['gross_mrr'] for row in rows):,.0f}",
        "12月累计净确认收入": f"${sum(row['recognized_revenue'] for row in rows):,.0f}",
        "12月累计平台贡献": f"${sum(row['contribution'] for row in rows):,.0f}",
        "首次月度转正": next(
            (str(row["month"]) for row in rows if row["contribution"] > 0),
            "未转正",
        ),
    })

display(Markdown("#### 第 12 个月\\n\\n" + markdown_table(
    month12_rows,
    ["情景", "月访客", "活跃付费", "标价 MRR", "净确认收入", "任务", "ASR 成本", "Rapid", "平台贡献", "贡献率"],
)))
display(Markdown("#### 12 个月累计\\n\\n" + markdown_table(
    annual_rows,
    ["情景", "12月累计标价收入", "12月累计净确认收入", "12月累计平台贡献", "首次月度转正"],
)))
"""
    ),
    markdown(
        """
### 3. 当前 $49 年付与建议 $59 年付敏感性
"""
    ),
    code(
        """
price_sensitivity_rows = []
for name, assumptions in SCENARIOS.items():
    current_rows = run_scenario(name, assumptions, CURRENT_ANNUAL_PRICE)
    recommended_rows = run_scenario(name, assumptions, RECOMMENDED_ANNUAL_PRICE)
    current_last = current_rows[-1]
    recommended_last = recommended_rows[-1]
    price_sensitivity_rows.append({
        "情景": name,
        "$49 年付 M12 净收入": f"${current_last['recognized_revenue']:,.0f}",
        "$59 年付 M12 净收入": f"${recommended_last['recognized_revenue']:,.0f}",
        "M12 净收入增加": f"${recommended_last['recognized_revenue'] - current_last['recognized_revenue']:,.0f}",
        "12月累计贡献增加": f"${sum(r['contribution'] for r in recommended_rows) - sum(r['contribution'] for r in current_rows):,.0f}",
    })
display(Markdown(markdown_table(
    price_sensitivity_rows,
    ["情景", "$49 年付 M12 净收入", "$59 年付 M12 净收入", "M12 净收入增加", "12月累计贡献增加"],
)))
"""
    ),
    markdown(
        """
### 4. 模型验证

以下检查在同一 Notebook 中自上而下执行，覆盖公式恒等式、边界值、情景单调性和结果可计算性。
"""
    ),
    code(
        """
validation_checks = []

def check(name, condition):
    assert condition, name
    validation_checks.append({"检查": name, "结果": "PASS"})

check(
    "ASR 分钟单价换算",
    abs(ASR_USD_PER_MINUTE - (0.00026 * 60 / 6.78)) < 1e-12,
)
check(
    "Creem 月付净额恒等式",
    abs(creem_net(8) - (8 * 0.961 - 0.40)) < 1e-12,
)
check(
    "流量端点保持设定值",
    all(
        abs(rows[0]["visitors"] - SCENARIOS[name]["visitors_m1"]) < 1e-8
        and abs(rows[-1]["visitors"] - SCENARIOS[name]["visitors_m12"]) < 1e-8
        for name, rows in forecast_rows.items()
    ),
)
check(
    "所有核心输出均为有限数",
    all(
        isfinite(row[field])
        for rows in forecast_rows.values()
        for row in rows
        for field in (
            "visitors",
            "active_subs",
            "total_jobs",
            "minutes",
            "gross_mrr",
            "recognized_revenue",
            "platform_cost",
            "contribution",
        )
    ),
)
check(
    "收入减成本等于平台贡献",
    all(
        abs(row["recognized_revenue"] - row["platform_cost"] - row["contribution"]) < 1e-9
        for rows in forecast_rows.values()
        for row in rows
    ),
)
check(
    "Low/Base/Upside 第12月付费数递增",
    forecast_rows["Low"][-1]["active_subs"]
    < forecast_rows["Base"][-1]["active_subs"]
    < forecast_rows["Upside"][-1]["active_subs"],
)
check(
    "$59 年付净确认收入高于 $49 年付",
    all(
        run_scenario(name, assumptions, 59)[-1]["recognized_revenue"]
        > run_scenario(name, assumptions, 49)[-1]["recognized_revenue"]
        for name, assumptions in SCENARIOS.items()
    ),
)
check(
    "分钟上限压力成本低于无上限60分钟极值",
    quota_cap_economics(59, 900)["variable_cost"]
    < quota_stress(59, 60)["asr_cost"] + quota_stress(59, 60)["resolver_cost"],
)

display(Markdown(markdown_table(validation_checks, ["检查", "结果"])))
"""
    ),
    markdown(
        """
## Takeaways

1. **保留 $8 月付，年付调到 $59。** $8 仍低于多数“完整工作流”竞品，适合首批用户验证；$59 年付约等于 38.5% 折扣，仍有明显年付吸引力。
2. **Pro 必须同时限制次数和分钟。** 推荐 300 次且 900 分钟/月，先到者为准；单条 60 分钟保持不变。若坚持 1,200 分钟，年付应接近 $69 才更健康。
3. **Free 暂时维持 3 次/日、单条 5 分钟。** 先加每日成本告警和滥用监控；有真实流量后再按“免费用户到付费转化”调整，而不是凭感觉收紧。
4. **RapidAPI 公开推广前升到 Pro。** 当前 Basic 的 100 次硬上限，在 35% 后备率下也只覆盖约 286 个总任务，无法支撑公开发布。
5. **不要把 Base 当承诺。** 第 12 个月达到 8,000 月访客、访客到新增付费 0.35%、月流失 8%，才会得到模型中的 Base 结果；生产库当前没有付费历史可以证明这些参数。
6. **每周记录四个成本驱动。** 成功转录分钟数、RapidAPI 后备率、每付费用户任务数、月流失率；满 30 个付费用户后再决定是否拆分 Creator / Power 两档。

### Further questions

- 真实 TikWM → RapidAPI 后备率是多少？应在 Worker 内加入匿名聚合计数。
- 真实付费用户的平均视频时长和 P95 时长是多少？
- 年付订单占比能否达到 40%，年付退款率是多少？
- 300 次的营销价值是否高于 900 分钟的理解成本？

### Caveats and assumptions

- D1 基线是 2026-07-25 的聚合快照，无真实订单和活跃订阅。
- RapidAPI 价格来自已登录账户页；供应商可能调整套餐。
- Cloudflare、R2、D1 按当前低流量套餐内用量估算，未计异常流量、攻击或日志留存扩张。
- 域名按 $11/年估算，未读取实际收据。
- 未计人工、营销、税务、退款处理、争议和内容合规成本。
"""
    ),
]

nbf.write(notebook, OUTPUT)
print(OUTPUT)
