UPDATE job_profiles
SET email = ''
WHERE email IS NULL;

UPDATE job_profiles
SET phone_number = ''
WHERE phone_number IS NULL;

ALTER TABLE job_profiles
    ALTER COLUMN email SET NOT NULL,
    ALTER COLUMN phone_number SET NOT NULL;