# Known Limitations

1. **Foundation only:** No business logic, database tables, auth flows, or product screens exist yet.
2. **YouTube Unlisted videos:** Not DRM; URLs can be shared or downloaded externally.
3. **Google Drive links:** Rely on Drive sharing settings; do not provide strict tenant-bound access revocation.
4. **No live credentials:** Razorpay, Cloudflare R2, email, and database URLs use safe placeholders only.
5. **Pre-existing reference files:** The `Files/` directory holds user-provided PDFs and is preserved outside the application build.
