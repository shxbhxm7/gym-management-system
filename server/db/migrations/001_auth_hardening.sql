-- Run once on an existing database after a backup, not after loading the fresh schema.
-- Expire all old invitation links: the new service stores hashes instead of raw tokens.
UPDATE invite_tokens SET used = 1 WHERE used = 0;
UPDATE invite_tokens SET token = SHA2(CONCAT(id, ':invalidated:', token), 256);
ALTER TABLE invite_tokens MODIFY COLUMN token CHAR(64) NOT NULL, ADD UNIQUE KEY unique_invite_token (token);
CREATE TABLE IF NOT EXISTS auth_sessions (
  id CHAR(36) PRIMARY KEY,
  user_id INT NOT NULL,
  gym_id INT NOT NULL,
  role ENUM('admin', 'client') NOT NULL,
  expires_at DATETIME NOT NULL,
  INDEX session_expiry (expires_at),
  INDEX session_user (gym_id, role, user_id),
  FOREIGN KEY (gym_id) REFERENCES gyms(id) ON DELETE CASCADE
);
-- Existing databases may already have payment_method/reference_note. Inspect first:
-- SHOW COLUMNS FROM payments;
-- If either is missing, use the corresponding ALTER (only once):
-- ALTER TABLE payments ADD COLUMN payment_method ENUM('cash','upi','card','bank_transfer','other') NOT NULL DEFAULT 'cash';
-- ALTER TABLE payments ADD COLUMN reference_note VARCHAR(255) DEFAULT NULL;
