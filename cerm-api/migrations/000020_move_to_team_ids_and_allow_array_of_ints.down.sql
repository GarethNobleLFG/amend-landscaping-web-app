DROP INDEX IF EXISTS idx_jobs_team_ids;

ALTER TABLE jobs
    ADD COLUMN team_id INT REFERENCES teams(id) ON DELETE SET NULL;

-- Best-effort rollback: keep the first assigned team if multiple existed
UPDATE jobs
SET team_id = team_ids[1]
WHERE cardinality(team_ids) > 0;

ALTER TABLE jobs
    DROP COLUMN team_ids;

CREATE INDEX IF NOT EXISTS idx_jobs_team_id ON jobs(team_id);