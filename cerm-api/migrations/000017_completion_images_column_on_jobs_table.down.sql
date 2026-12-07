-- Down: remove completion_images from jobs
ALTER TABLE jobs
DROP COLUMN IF EXISTS completion_images;