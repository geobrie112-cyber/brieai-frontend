# Security Guide

Implemented foundations:

- anonymous device sessions with signed bearer tokens
- protected admin knowledge endpoints
- public `/teach` disabled
- inline `learn:` poisoning blocked
- CORS allowlist
- structured errors
- rate limiting by user/IP window
- D1 user IDs on user-owned records
- raw model output hidden unless non-production debug is enabled
- Google/Wikipedia/DuckDuckGo timeouts and fallback
- local project-index exclusions for generated, secret, and binary files

Still required before production:

- create D1 and R2 resources
- set all Worker secrets
- deploy private GPU model server
- put model server behind private ingress or strict firewall
- replace debug release signing
- add real email auth when BRIE accounts launch
