DROP INDEX IF EXISTS idx_jobs_team_id;

ALTER TABLE jobs
    ADD COLUMN team_ids INT[] NOT NULL DEFAULT '{}';

-- Preserve any existing single-team assignment
UPDATE jobs
SET team_ids = ARRAY[team_id]
WHERE team_id IS NOT NULL;

ALTER TABLE jobs
    DROP COLUMN team_id;

CREATE INDEX IF NOT EXISTS idx_jobs_team_ids ON jobs USING GIN (team_ids);