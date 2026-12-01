-- Steps 63 and 64 (D-181): an activity is archived instead of deleted (PROD-016).
--
-- WHY: an archived activity is hidden everywhere at once and can be restored for 30 days; then the server's removal job
-- deletes it as a delete did. Null means live. The index serves that job and an owner's list of archived activities.

ALTER TABLE "H5PContent" ADD COLUMN "archivedAt" TIMESTAMP(3);

CREATE INDEX "H5PContent_archivedAt_idx" ON "H5PContent"("archivedAt");
