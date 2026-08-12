# Production Checklist

- [ ] Create D1 database and apply migrations.
- [ ] Create R2 bucket for uploads.
- [ ] Set Worker secrets.
- [ ] Configure strict `ALLOWED_ORIGINS`.
- [ ] Deploy private model server.
- [ ] Train and load BRIE transformer checkpoint.
- [ ] Confirm `/teach` returns 410.
- [ ] Confirm admin knowledge requires `ADMIN_API_KEY`.
- [ ] Confirm Flutter creates anonymous session.
- [ ] Confirm no raw model debug data appears in production chat.
- [ ] Replace Android debug release signing.
- [ ] Run Flutter, Worker, and Python tests.
