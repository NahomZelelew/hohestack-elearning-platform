-- Interactive E-Learning Platform — MySQL 8.0.16+ schema
-- Engine: InnoDB | Charset: utf8mb4

CREATE DATABASE IF NOT EXISTS elearning
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE elearning;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS content_reports, course_reviews, certificates,
  quiz_answers, quiz_attempts, question_accepted_answers, question_options,
  questions, quizzes, exercise_submissions, exercises, lesson_progress,
  enrollments, lesson_resources, lessons, course_modules, course_objectives,
  courses, categories, refresh_tokens, password_reset_tokens, users, roles;

SET FOREIGN_KEY_CHECKS = 1;

-- 1. ROLES & USERS

CREATE TABLE roles (
  id          TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name        VARCHAR(30)  NOT NULL,
  description VARCHAR(255) NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_roles_name (name)
) ENGINE=InnoDB;

INSERT INTO roles (name, description) VALUES
  ('Student',    'Enrolls in courses, practices code, takes quizzes, earns certificates'),
  ('Instructor', 'Creates and manages courses, lessons, exercises and quizzes'),
  ('Admin',      'Manages users, courses, categories, platform settings and reports');

CREATE TABLE users (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  role_id           TINYINT UNSIGNED NOT NULL,
  full_name         VARCHAR(120) NOT NULL,
  email             VARCHAR(190) NOT NULL,
  password_hash     VARCHAR(255) NOT NULL,            -- bcrypt hash only
  avatar_url        VARCHAR(500) NULL,
  bio               TEXT NULL,
  status              ENUM('active','suspended','pending') NOT NULL DEFAULT 'active',
  audience_track      ENUM('kids','adults') NULL,
  age_group           VARCHAR(20) NULL,
  parent_pin_hash     VARCHAR(255) NULL,
  daily_limit_minutes INT UNSIGNED NULL,
  email_verified_at   TIMESTAMP NULL,
  last_login_at       TIMESTAMP NULL,
  created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_role_status (role_id, status),
  CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles (id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE password_reset_tokens (
  id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id    BIGINT UNSIGNED NOT NULL,
  token_hash CHAR(64) NOT NULL,                       -- SHA-256 of the emailed token
  expires_at TIMESTAMP NOT NULL,
  used_at    TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_prt_token (token_hash),
  KEY idx_prt_user (user_id),
  CONSTRAINT fk_prt_user FOREIGN KEY (user_id) REFERENCES users (id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE refresh_tokens (                         -- for JWT access + refresh flow
  id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id    BIGINT UNSIGNED NOT NULL,
  token_hash CHAR(64) NOT NULL,
  user_agent VARCHAR(255) NULL,
  expires_at TIMESTAMP NOT NULL,
  revoked_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_rt_token (token_hash),
  KEY idx_rt_user_expiry (user_id, expires_at),
  CONSTRAINT fk_rt_user FOREIGN KEY (user_id) REFERENCES users (id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;


-- 2. CATALOG: CATEGORIES, COURSES, MODULES, LESSONS

CREATE TABLE categories (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  parent_id   INT UNSIGNED NULL,
  name        VARCHAR(100) NOT NULL,
  slug        VARCHAR(120) NOT NULL,
  description VARCHAR(500) NULL,
  icon        VARCHAR(100) NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_categories_slug (slug),
  KEY idx_categories_parent (parent_id),
  CONSTRAINT fk_categories_parent FOREIGN KEY (parent_id) REFERENCES categories (id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE courses (
  id                         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  instructor_id              BIGINT UNSIGNED NOT NULL,
  category_id                INT UNSIGNED NOT NULL,
  title                      VARCHAR(200) NOT NULL,
  slug                       VARCHAR(220) NOT NULL,
  short_description          VARCHAR(300) NOT NULL,
  description                MEDIUMTEXT NULL,
    thumbnail_url              VARCHAR(500) NULL,
  difficulty                 ENUM('beginner','intermediate','advanced') NOT NULL DEFAULT 'beginner',
  audience                   ENUM('kids','adults','all') NOT NULL DEFAULT 'adults',
  story_theme                VARCHAR(100) NULL,
  estimated_duration_minutes INT UNSIGNED NULL,
  pass_percentage            TINYINT UNSIGNED NOT NULL DEFAULT 70,   -- required for certificate
  is_featured                TINYINT(1) NOT NULL DEFAULT 0,
  status                     ENUM('draft','published','archived') NOT NULL DEFAULT 'draft',
  published_at               TIMESTAMP NULL,
  created_at                 TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at                 TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_courses_slug (slug),
  KEY idx_courses_instructor (instructor_id),
  KEY idx_courses_listing (status, category_id, difficulty),
  KEY idx_courses_featured (is_featured, status),
  KEY idx_courses_audience (audience),
  FULLTEXT KEY ft_courses_search (title, short_description),
  CONSTRAINT chk_courses_pass CHECK (pass_percentage BETWEEN 1 AND 100),
  CONSTRAINT fk_courses_instructor FOREIGN KEY (instructor_id) REFERENCES users (id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_courses_category FOREIGN KEY (category_id) REFERENCES categories (id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE course_objectives (                      -- "what you will learn" bullets
  id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  course_id  BIGINT UNSIGNED NOT NULL,
  objective  VARCHAR(300) NOT NULL,
  position   SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_objectives_course (course_id, position),
  CONSTRAINT fk_objectives_course FOREIGN KEY (course_id) REFERENCES courses (id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE course_modules (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  course_id   BIGINT UNSIGNED NOT NULL,
  title       VARCHAR(200) NOT NULL,
  description VARCHAR(500) NULL,
  position    SMALLINT UNSIGNED NOT NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_modules_course_position (course_id, position),
  CONSTRAINT fk_modules_course FOREIGN KEY (course_id) REFERENCES courses (id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE lessons (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  module_id         BIGINT UNSIGNED NOT NULL,
    title             VARCHAR(200) NOT NULL,
  slug              VARCHAR(220) NOT NULL,
  content           MEDIUMTEXT NOT NULL,              -- Markdown / HTML with code blocks
  video_url         VARCHAR(500) NULL,
  story_intro       TEXT NULL,
  position          SMALLINT UNSIGNED NOT NULL,
  estimated_minutes SMALLINT UNSIGNED NULL,
  is_preview        TINYINT(1) NOT NULL DEFAULT 0,    -- free to view without enrolling
  status            ENUM('draft','published') NOT NULL DEFAULT 'draft',
  created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_lessons_module_position (module_id, position),
  UNIQUE KEY uq_lessons_module_slug (module_id, slug),
  FULLTEXT KEY ft_lessons_search (title, content),
  CONSTRAINT fk_lessons_module FOREIGN KEY (module_id) REFERENCES course_modules (id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE lesson_resources (                       -- uploaded learning materials
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  lesson_id   BIGINT UNSIGNED NOT NULL,
  title       VARCHAR(200) NOT NULL,
  file_url    VARCHAR(500) NOT NULL,
  mime_type   VARCHAR(100) NULL,
  size_bytes  BIGINT UNSIGNED NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_resources_lesson (lesson_id),
  CONSTRAINT fk_resources_lesson FOREIGN KEY (lesson_id) REFERENCES lessons (id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;


-- 3. ENROLLMENT & PROGRESS

CREATE TABLE enrollments (
  id               BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id          BIGINT UNSIGNED NOT NULL,
  course_id        BIGINT UNSIGNED NOT NULL,
  status           ENUM('active','completed','dropped') NOT NULL DEFAULT 'active',
  last_lesson_id   BIGINT UNSIGNED NULL,              -- powers "Continue learning"
  last_accessed_at TIMESTAMP NULL,
  enrolled_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at     TIMESTAMP NULL,
  updated_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_enrollment_user_course (user_id, course_id),
  KEY idx_enrollments_course (course_id, status),
  KEY idx_enrollments_recent (user_id, last_accessed_at),
  CONSTRAINT fk_enroll_user   FOREIGN KEY (user_id)   REFERENCES users (id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_enroll_course FOREIGN KEY (course_id) REFERENCES courses (id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_enroll_lastlesson FOREIGN KEY (last_lesson_id) REFERENCES lessons (id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE lesson_progress (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  enrollment_id BIGINT UNSIGNED NOT NULL,
  lesson_id     BIGINT UNSIGNED NOT NULL,
  status        ENUM('in_progress','completed') NOT NULL DEFAULT 'in_progress',
  first_viewed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_viewed_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  completed_at  TIMESTAMP NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_progress_enrollment_lesson (enrollment_id, lesson_id),
  KEY idx_progress_lesson (lesson_id),
  KEY idx_progress_status (enrollment_id, status),
  CONSTRAINT fk_progress_enrollment FOREIGN KEY (enrollment_id) REFERENCES enrollments (id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_progress_lesson FOREIGN KEY (lesson_id) REFERENCES lessons (id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;


-- 4. EXERCISES (auto-evaluated coding tasks)

-- course_id is required; lesson_id is optional so an exercise can belong to
-- a lesson OR sit at course level. The API must verify lesson.course = course.

CREATE TABLE exercises (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  course_id     BIGINT UNSIGNED NOT NULL,
  lesson_id     BIGINT UNSIGNED NULL,
  title         VARCHAR(200) NOT NULL,
  instructions  MEDIUMTEXT NOT NULL,
  exercise_type ENUM('html_css_js','javascript_function','output_match') NOT NULL DEFAULT 'html_css_js',
  starter_html  MEDIUMTEXT NULL,
  starter_css   MEDIUMTEXT NULL,
  starter_js    MEDIUMTEXT NULL,
  solution_html MEDIUMTEXT NULL,                      -- never exposed to students
  solution_css  MEDIUMTEXT NULL,
  solution_js   MEDIUMTEXT NULL,
  check_config  JSON NOT NULL,                        -- test definitions run client-side in sandbox, e.g.
                                                      -- {"tests":[{"type":"selector_exists","selector":"h1"},
                                                      --           {"type":"text_equals","selector":"h1","value":"Hello"},
                                                      --           {"type":"js_return","call":"add(2,3)","expect":5}]}
  hint          VARCHAR(500) NULL,
  points        SMALLINT UNSIGNED NOT NULL DEFAULT 10,
  position      SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  is_required   TINYINT(1) NOT NULL DEFAULT 0,        -- required for certificate eligibility
  status        ENUM('draft','published') NOT NULL DEFAULT 'draft',
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_exercises_course (course_id, position),
  KEY idx_exercises_lesson (lesson_id, position),
  FULLTEXT KEY ft_exercises_search (title, instructions),
  CONSTRAINT fk_exercises_course FOREIGN KEY (course_id) REFERENCES courses (id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_exercises_lesson FOREIGN KEY (lesson_id) REFERENCES lessons (id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE exercise_submissions (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  exercise_id   BIGINT UNSIGNED NOT NULL,
  user_id       BIGINT UNSIGNED NOT NULL,
  attempt_no    SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  submitted_html MEDIUMTEXT NULL,
  submitted_css  MEDIUMTEXT NULL,
  submitted_js   MEDIUMTEXT NULL,
  is_correct    TINYINT(1) NOT NULL DEFAULT 0,
  score         SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  test_results  JSON NULL,                            -- per-test pass/fail + feedback messages
  feedback      VARCHAR(1000) NULL,
  submitted_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_submission_attempt (exercise_id, user_id, attempt_no),
  KEY idx_submissions_user (user_id, submitted_at),
  KEY idx_submissions_correct (exercise_id, user_id, is_correct),
  CONSTRAINT fk_submissions_exercise FOREIGN KEY (exercise_id) REFERENCES exercises (id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_submissions_user FOREIGN KEY (user_id) REFERENCES users (id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;


-- 5. QUIZZES

CREATE TABLE quizzes (
  id                 BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  course_id          BIGINT UNSIGNED NOT NULL,
  module_id          BIGINT UNSIGNED NULL,            -- NULL = course-level / final exam
  title              VARCHAR(200) NOT NULL,
  description        VARCHAR(500) NULL,
  time_limit_minutes SMALLINT UNSIGNED NULL,          -- NULL = untimed
  pass_percentage    TINYINT UNSIGNED NOT NULL DEFAULT 70,
  max_attempts       TINYINT UNSIGNED NULL,           -- NULL = unlimited
  is_required        TINYINT(1) NOT NULL DEFAULT 0,   -- required for certificate eligibility
  shuffle_questions  TINYINT(1) NOT NULL DEFAULT 0,
  status             ENUM('draft','published') NOT NULL DEFAULT 'draft',
  created_at         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_quizzes_course (course_id, status),
  KEY idx_quizzes_module (module_id),
  CONSTRAINT chk_quizzes_pass CHECK (pass_percentage BETWEEN 1 AND 100),
  CONSTRAINT fk_quizzes_course FOREIGN KEY (course_id) REFERENCES courses (id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_quizzes_module FOREIGN KEY (module_id) REFERENCES course_modules (id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE questions (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  quiz_id       BIGINT UNSIGNED NOT NULL,
  question_type ENUM('multiple_choice','true_false','short_answer') NOT NULL,
  body          TEXT NOT NULL,
  explanation   VARCHAR(1000) NULL,                   -- shown after submission
  points        SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  position      SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_questions_quiz (quiz_id, position),
  CONSTRAINT fk_questions_quiz FOREIGN KEY (quiz_id) REFERENCES quizzes (id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE question_options (                       -- choices for multiple_choice & true_false
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  question_id BIGINT UNSIGNED NOT NULL,
  body        VARCHAR(500) NOT NULL,
  is_correct  TINYINT(1) NOT NULL DEFAULT 0,
  position    SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_options_question (question_id, position),
  CONSTRAINT fk_options_question FOREIGN KEY (question_id) REFERENCES questions (id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE question_accepted_answers (              -- accepted answers for short_answer
  id             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  question_id    BIGINT UNSIGNED NOT NULL,
  answer_text    VARCHAR(500) NOT NULL,
  case_sensitive TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_accepted_question (question_id),
  CONSTRAINT fk_accepted_question FOREIGN KEY (question_id) REFERENCES questions (id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE quiz_attempts (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  quiz_id      BIGINT UNSIGNED NOT NULL,
  user_id      BIGINT UNSIGNED NOT NULL,
  attempt_no   SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  status       ENUM('in_progress','submitted','expired') NOT NULL DEFAULT 'in_progress',
  score        DECIMAL(7,2) NULL,
  max_score    DECIMAL(7,2) NULL,
  percentage   DECIMAL(5,2) NULL,
  passed       TINYINT(1) NULL,
  started_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  submitted_at TIMESTAMP NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_attempt_no (quiz_id, user_id, attempt_no),
  KEY idx_attempts_user (user_id, submitted_at),
  KEY idx_attempts_passed (quiz_id, user_id, passed),
  CONSTRAINT fk_attempts_quiz FOREIGN KEY (quiz_id) REFERENCES quizzes (id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_attempts_user FOREIGN KEY (user_id) REFERENCES users (id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE quiz_answers (
  id                 BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  attempt_id         BIGINT UNSIGNED NOT NULL,
  question_id        BIGINT UNSIGNED NOT NULL,
  selected_option_id BIGINT UNSIGNED NULL,            -- MC / true-false
  answer_text        VARCHAR(1000) NULL,              -- short answer
  is_correct         TINYINT(1) NULL,
  points_awarded     DECIMAL(6,2) NOT NULL DEFAULT 0,
  answered_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_answer_attempt_question (attempt_id, question_id),
  KEY idx_answers_question (question_id),
  KEY idx_answers_option (selected_option_id),
  CONSTRAINT fk_answers_attempt FOREIGN KEY (attempt_id) REFERENCES quiz_attempts (id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_answers_question FOREIGN KEY (question_id) REFERENCES questions (id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_answers_option FOREIGN KEY (selected_option_id) REFERENCES question_options (id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;


-- 6. CERTIFICATES & REVIEWS

CREATE TABLE certificates (
  id               BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  enrollment_id    BIGINT UNSIGNED NOT NULL,          -- user + course derive from this
  certificate_code CHAR(36) NOT NULL DEFAULT (UUID()),-- public verification ID / QR payload
  issued_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  pdf_url          VARCHAR(500) NULL,
  revoked_at       TIMESTAMP NULL,
  revoked_reason   VARCHAR(255) NULL,
  created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_certificate_enrollment (enrollment_id),  -- one certificate per enrollment
  UNIQUE KEY uq_certificate_code (certificate_code),
  CONSTRAINT fk_certificates_enrollment FOREIGN KEY (enrollment_id) REFERENCES enrollments (id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE course_reviews (
  id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  course_id  BIGINT UNSIGNED NOT NULL,
  user_id    BIGINT UNSIGNED NOT NULL,
  rating     TINYINT UNSIGNED NOT NULL,
  comment    VARCHAR(2000) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_review_user_course (user_id, course_id),
  KEY idx_reviews_course (course_id, rating),
  CONSTRAINT chk_reviews_rating CHECK (rating BETWEEN 1 AND 5),
  CONSTRAINT fk_reviews_course FOREIGN KEY (course_id) REFERENCES courses (id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_reviews_user FOREIGN KEY (user_id) REFERENCES users (id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

-- 7. ADMIN MODERATION ("reported learning content")

CREATE TABLE content_reports (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  reporter_id BIGINT UNSIGNED NOT NULL,
  target_type ENUM('course','lesson','exercise','quiz') NOT NULL,
  target_id   BIGINT UNSIGNED NOT NULL,
  reason      VARCHAR(255) NOT NULL,
  details     TEXT NULL,
  status      ENUM('open','resolved','dismissed') NOT NULL DEFAULT 'open',
  admin_notes TEXT NULL,
  resolved_by BIGINT UNSIGNED NULL,
  resolved_at TIMESTAMP NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_content_reports_status (status, created_at),
  KEY idx_content_reports_target (target_type, target_id),
  KEY idx_content_reports_reporter (reporter_id),
  CONSTRAINT fk_content_reports_reporter FOREIGN KEY (reporter_id) REFERENCES users (id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_content_reports_resolver FOREIGN KEY (resolved_by) REFERENCES users (id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;
