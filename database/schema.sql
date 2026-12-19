-- Student Management System - MySQL Schema
-- Compatible with MySQL 8.0+ (local MySQL, Railway, Aiven)

CREATE DATABASE IF NOT EXISTS student_management
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE student_management;

CREATE TABLE IF NOT EXISTS students (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  student_code VARCHAR(32) NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  course VARCHAR(120) NOT NULL,
  department VARCHAR(100) NOT NULL,
  year_of_study TINYINT UNSIGNED NOT NULL,
  enrollment_date DATE NOT NULL,
  status ENUM('Active', 'Graduated', 'Inactive') NOT NULL DEFAULT 'Active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_students_student_code (student_code),
  UNIQUE KEY uq_students_email (email),
  KEY idx_students_department (department),
  KEY idx_students_status (status),
  CONSTRAINT chk_students_year_of_study CHECK (year_of_study BETWEEN 1 AND 6)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
