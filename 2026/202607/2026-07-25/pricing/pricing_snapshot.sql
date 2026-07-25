-- ReelTranscript pricing snapshot, reviewed and executed on 2026-07-25.
-- Currency values are USD. Percent fields are decimal ratios.

WITH headline_metrics (
  asr_cost_per_minute_usd,
  asr_cost_5min_usd,
  monthly_net_after_creem_usd,
  annual49_monthly_net_usd,
  rapid_basic_limit,
  rapid_pro_limit,
  recommended_annual_price_usd,
  recommended_monthly_minutes,
  base_m12_gross_mrr_usd,
  base_m12_active_subs
) AS (
  VALUES (0.002301, 0.011504, 7.288, 3.891, 100, 6000, 59, 900, 652.9840, 96.5001)
)
SELECT * FROM headline_metrics;

WITH quota_stress (
  duration_order,
  avg_duration_label,
  avg_duration_min,
  plan,
  net_revenue_usd,
  asr_cost_usd,
  resolver_cost_usd,
  contribution_usd,
  contribution_margin_pct,
  jobs,
  fallback_rate
) AS (
  VALUES
    (1, '1.5 min', 1.5, 'Monthly $8', 7.069360, 1.035398, 0.315000, 5.718962, 0.808979, 300, 0.35),
    (1, '1.5 min', 1.5, 'Annual $49', 3.774027, 1.035398, 0.315000, 2.423629, 0.642186, 300, 0.35),
    (1, '1.5 min', 1.5, 'Annual $59', 4.550836, 1.035398, 0.315000, 3.200438, 0.703264, 300, 0.35),
    (2, '3 min', 3.0, 'Monthly $8', 7.069360, 2.070796, 0.315000, 4.683564, 0.662516, 300, 0.35),
    (2, '3 min', 3.0, 'Annual $49', 3.774027, 2.070796, 0.315000, 1.388231, 0.367838, 300, 0.35),
    (2, '3 min', 3.0, 'Annual $59', 4.550836, 2.070796, 0.315000, 2.165039, 0.475745, 300, 0.35),
    (3, '5 min', 5.0, 'Monthly $8', 7.069360, 3.451327, 0.315000, 3.303033, 0.467232, 300, 0.35),
    (3, '5 min', 5.0, 'Annual $49', 3.774027, 3.451327, 0.315000, 0.007700, 0.002040, 300, 0.35),
    (3, '5 min', 5.0, 'Annual $59', 4.550836, 3.451327, 0.315000, 0.784508, 0.172388, 300, 0.35),
    (4, '10 min', 10.0, 'Monthly $8', 7.069360, 6.902655, 0.315000, -0.148295, -0.020977, 300, 0.35),
    (4, '10 min', 10.0, 'Annual $49', 3.774027, 6.902655, 0.315000, -3.443627, -0.912454, 300, 0.35),
    (4, '10 min', 10.0, 'Annual $59', 4.550836, 6.902655, 0.315000, -2.666819, -0.586006, 300, 0.35)
)
SELECT * FROM quota_stress
ORDER BY duration_order ASC, plan ASC;

WITH scenario_month12 (
  scenario,
  visitors,
  active_subs,
  gross_mrr_usd,
  recognized_revenue_usd,
  total_jobs,
  minutes,
  asr_cost_usd,
  rapid_tier,
  rapid_cost_usd,
  contribution_usd,
  contribution_margin_pct
) AS (
  VALUES
    ('Low', 2000.00, 10.2986, 69.6874, 62.4298, 516.96, 867.52, 1.9961, 'Pro', 2.0000, 52.5171, 0.841218),
    ('Base', 8000.00, 96.5001, 652.9840, 584.9788, 6169.01, 14078.51, 32.3930, 'Pro', 2.0000, 544.6691, 0.931092),
    ('Upside', 20000.00, 414.7317, 2806.3511, 2514.0829, 35904.88, 101954.63, 234.5859, 'Ultra', 5.0000, 2268.5803, 0.902349)
)
SELECT * FROM scenario_month12
ORDER BY active_subs ASC;
