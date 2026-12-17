-- job_opening.title allows 200 characters (V10, admin form) but job_application.job_title, which
-- copies it at submission time, only allowed 150. A long opening title made every application to
-- that role fail with "Data too long" (HTTP 500). Widen the copy to match. Online, in-place change
-- for VARCHAR growth within the same length-byte range.
ALTER TABLE job_application MODIFY job_title VARCHAR(200) NOT NULL;
