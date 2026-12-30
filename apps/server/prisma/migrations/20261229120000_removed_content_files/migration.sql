-- A file that a save removes from an activity is marked with the time instead of deleted (H5P-004, H5P-006).
--
-- WHY: an open form or a copied piece may still name the file, and its next save must find it. Null means that the
-- activity has the file, so every row that exists stays as it is. The clean-up job deletes a marked file when its time
-- is over; the index serves that job.

ALTER TABLE "H5PContentFile" ADD COLUMN "removedAt" TIMESTAMP(3);

CREATE INDEX "H5PContentFile_removedAt_idx" ON "H5PContentFile"("removedAt");
