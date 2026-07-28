-- Add a dedicated, nullable received-date field to JobCard so the "Received Date"
-- on the job card is a manually-entered value (distinct from the auto document
-- date) and is null until the user sets it.
ALTER TABLE "JobCard" ADD COLUMN "receivedDate" TIMESTAMP(3);
