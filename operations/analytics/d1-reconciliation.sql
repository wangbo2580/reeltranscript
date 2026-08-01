-- Apply migrations/0006_operational_funnel.sql before using the first two queries.

-- Daily canonical funnel by platform, auth state, and workflow.
SELECT day, platform, login_state, workflow_mode, event, outcome, reason,
       SUM(event_count) AS events,
       CASE WHEN SUM(event_count) > 0
            THEN ROUND(1.0 * SUM(duration_ms) / SUM(event_count))
       END AS avg_duration_ms
  FROM operational_funnel
 WHERE day >= date('now', '-28 days')
 GROUP BY day, platform, login_state, workflow_mode, event, outcome, reason
 ORDER BY day DESC, platform, workflow_mode, event;

-- Resolver and ASR operational truth retained from migration 0005.
SELECT day, platform, provider,
       resolver_attempts, resolver_successes,
       transcription_attempts, transcription_successes,
       duration_seconds
  FROM operational_metrics
 WHERE day >= date('now', '-28 days')
 ORDER BY day DESC, platform, provider;

-- Production billing truth. Review exact status semantics before treating a row as revenue.
SELECT date(created_at) AS day, plan, mode, status, currency,
       COUNT(*) AS orders,
       SUM(COALESCE(amount, 0)) AS amount_minor_units
  FROM orders
 WHERE provider = 'creem'
 GROUP BY date(created_at), plan, mode, status, currency
 ORDER BY day DESC;
