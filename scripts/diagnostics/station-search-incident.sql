-- Supabase unified logs. Supply the same explicit UTC window as Vercel (up to 24h).
SELECT
  toStartOfMinute(timestamp) AS minute_utc,
  source,
  multiIf(
    source = 'edge_logs', log_attributes['response.status_code'],
    log_attributes['parsed.sql_state_code']
  ) AS status_or_sqlstate,
  count() AS events,
  countIf(source = 'edge_logs'
    AND toFloat64OrZero(log_attributes['response.origin_time']) >= 8000) AS upstream_8s_or_more
FROM logs
WHERE (source = 'edge_logs'
       AND log_attributes['request.path'] = '/rest/v1/rpc/nearby_clinics_page')
   OR (source = 'postgres_logs'
       AND (position(log_attributes['parsed.query'], 'nearby_clinics_page') > 0
         OR position(log_attributes['parsed.context'], 'nearby_clinics_page') > 0)
       AND log_attributes['parsed.sql_state_code'] != '00000')
GROUP BY minute_utc, source, status_or_sqlstate
ORDER BY minute_utc, source, status_or_sqlstate
