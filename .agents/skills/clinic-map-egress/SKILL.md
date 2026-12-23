---
name: clinic-map-egress
description: Verify Vercel bot mitigation, public read caching, and Supabase uncached egress for the English clinic map. Use for cost spikes, 402 checks, or post-change comparisons.
---

1. Read [the project operations guide](../../../docs/search-and-bot-operations.md) for cache scope and crawler policy.
2. Compare matching UTC windows. Verify the active Vercel rule and use the documented read-only Supabase diagnostics.
3. Verify a known clinic detail and a default station listing. Report measured counts, bytes, and any unavailable fields.
