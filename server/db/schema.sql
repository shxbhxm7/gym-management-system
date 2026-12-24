CREATE TABLE IF NOT EXISTS gyms (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  owner_email VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  gym_id INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (gym_id) REFERENCES gyms(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS clients (
  id INT AUTO_INCREMENT PRIMARY KEY,
  gym_id INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) DEFAULT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (gym_id) REFERENCES gyms(id) ON DELETE CASCADE,
  UNIQUE KEY unique_email_per_gym (email, gym_id)
);

CREATE TABLE IF NOT EXISTS invite_tokens (
  id INT AUTO_INCREMENT PRIMARY KEY,
  client_id INT NOT NULL,
  token CHAR(64) NOT NULL UNIQUE,
  used TINYINT(1) NOT NULL DEFAULT 0,
  expires_at DATETIME NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS membership_plans (
  id INT AUTO_INCREMENT PRIMARY KEY,
  gym_id INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  duration_in_months INT NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (gym_id) REFERENCES gyms(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS subscriptions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  client_id INT NOT NULL,
  plan_id INT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status ENUM('active', 'expired', 'cancelled') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX subscription_lookup (client_id, status, end_date, start_date),
  FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE,
  FOREIGN KEY (plan_id) REFERENCES membership_plans(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  subscription_id INT NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  status ENUM('paid', 'pending', 'failed') NOT NULL DEFAULT 'paid',
  payment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  payment_method ENUM('cash', 'upi', 'card', 'bank_transfer', 'other') NOT NULL DEFAULT 'cash',
  reference_note VARCHAR(255) DEFAULT NULL,
  FOREIGN KEY (subscription_id) REFERENCES subscriptions(id) ON DELETE CASCADE
);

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

CREATE TABLE IF NOT EXISTS renewal_notices (
 subscription_id INT NOT NULL, due DATE NOT NULL, created_at DATETIME NOT NULL,
 PRIMARY KEY(subscription_id,due),
 FOREIGN KEY(subscription_id) REFERENCES subscriptions(id) ON DELETE CASCADE
);
