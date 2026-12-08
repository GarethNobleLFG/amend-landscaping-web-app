-- Up: add completion_images to jobs
ALTER TABLE jobs
ADD COLUMN completion_images TEXT[] NOT NULL DEFAULT '{}';