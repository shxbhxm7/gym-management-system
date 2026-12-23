
CREATE TABLE IF NOT EXISTS gym_settings (
 gym_id INT PRIMARY KEY, FOREIGN KEY(gym_id) REFERENCES gyms(id) ON DELETE CASCADE,
 contact VARCHAR(150) NOT NULL DEFAULT '',
 hours VARCHAR(150) NOT NULL DEFAULT '',
 reminders BOOLEAN NOT NULL DEFAULT FALSE
);
CREATE TABLE IF NOT EXISTS recovery (
 gym_id INT NOT NULL, role ENUM('admin','client') NOT NULL, user_id INT NOT NULL,
 digest CHAR(64) NOT NULL UNIQUE, expires DATETIME NOT NULL,
 PRIMARY KEY (gym_id, role, user_id),
 FOREIGN KEY (gym_id) REFERENCES gyms(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS visits (
 client_id INT NOT NULL, visit_day DATE NOT NULL, checked_at DATETIME NOT NULL,
 PRIMARY KEY(client_id,visit_day), INDEX(visit_day),
 FOREIGN KEY(client_id) REFERENCES clients(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS holds (
 subscription_id INT PRIMARY KEY, frozen_on DATE NOT NULL,
 FOREIGN KEY(subscription_id) REFERENCES subscriptions(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS reminder_log (
 subscription_id INT NOT NULL, due DATE NOT NULL, days_left INT NOT NULL,
 sent BOOLEAN DEFAULT FALSE, attempted DATETIME NOT NULL,
 PRIMARY KEY(subscription_id,due,days_left),
 FOREIGN KEY(subscription_id) REFERENCES subscriptions(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS activity (
 id BIGINT AUTO_INCREMENT PRIMARY KEY, gym_id INT NOT NULL, actor VARCHAR(255) NOT NULL,
 action_name VARCHAR(255) NOT NULL, happened DATETIME NOT NULL,
 INDEX(gym_id,id), FOREIGN KEY(gym_id) REFERENCES gyms(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS gym_logos (
 gym_id INT PRIMARY KEY, logo MEDIUMTEXT NOT NULL,
 FOREIGN KEY(gym_id) REFERENCES gyms(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS client_contacts (
 client_id INT PRIMARY KEY, phone VARCHAR(20) NOT NULL,
 FOREIGN KEY(client_id) REFERENCES clients(id) ON DELETE CASCADE
);
