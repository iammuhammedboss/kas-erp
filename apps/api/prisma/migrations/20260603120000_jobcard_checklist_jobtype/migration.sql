-- Add editable reception checklist (JSON) and Job Type override to JobCard.
-- Both nullable/additive — safe to apply to existing data.
ALTER TABLE "JobCard" ADD COLUMN IF NOT EXISTS "receptionChecklist" JSONB;
ALTER TABLE "JobCard" ADD COLUMN IF NOT EXISTS "jobType" TEXT;
