CREATE TABLE IF NOT EXISTS renewal_notices (
 subscription_id INT NOT NULL, due DATE NOT NULL, created_at DATETIME NOT NULL,
 PRIMARY KEY(subscription_id,due),
 FOREIGN KEY(subscription_id) REFERENCES subscriptions(id) ON DELETE CASCADE
);
