-- Additive indexes for staff inbox queries (2026-11-27). No data change; online DDL on InnoDB.
-- Supports the per-row "latest notification status" subquery in StaffInboxService.SUMMARY.
ALTER TABLE outbox_event ADD KEY idx_outbox_aggregate (aggregate_type, aggregate_id, event_type, id);
-- Supports the unfiltered "ORDER BY created_at DESC, id DESC" application inbox listing.
ALTER TABLE job_application ADD KEY idx_job_app_created (created_at, id);
