-- Supabase unified logs. Pass matching explicit UTC bounds, at most 24 hours.
-- Counts all observed Edge responses for quota checks. Classifies selected query shapes.

SELECT
  route_group,
  count() AS responses,
  countIf(status = '402') AS quota_402,
  countIf(startsWith(status, '5')) AS failures_5xx,
  countIf(toFloat64OrZero(log_attributes['response.origin_time']) >= 8000) AS upstream_8s_or_more,
  countIf(log_attributes['response.origin_time'] != '') AS responses_with_origin_time
FROM (
  SELECT
    multiIf(
    endsWith(splitByChar('?', request_url)[1], '/rest/v1/rpc/nearby_clinics_page'), 'station_rpc',
    endsWith(splitByChar('?', request_url)[1], '/rest/v1/clinics')
      AND (position(request_url, 'select=id%2Chira_code%2Cname_en') > 0
        OR position(request_url, 'select=id,hira_code,name_en') > 0), 'detail_fields',
    endsWith(splitByChar('?', request_url)[1], '/rest/v1/rpc/search_hira_directory_202609'), 'directory_search_rpc',
    'other'
  ) AS route_group,
    status, log_attributes
  FROM (
    SELECT trimBoth(splitByChar('|',event_message)[2]) AS status,
      trimBoth(splitByChar('|',event_message)[3]) AS request_url, log_attributes
    FROM logs WHERE source = 'edge_logs'
  ) AS edge
) AS classified
GROUP BY route_group
ORDER BY responses DESC
