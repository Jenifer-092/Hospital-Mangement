-- Hospital Management System - MySQL script (optional: Hibernate can create the table itself)
CREATE DATABASE IF NOT EXISTS hospital_management_db;
USE hospital_management_db;

CREATE TABLE IF NOT EXISTS Patients (
    PatientID      INT AUTO_INCREMENT PRIMARY KEY,
    PatientName    VARCHAR(100) NOT NULL,
    Age            INT          NOT NULL,
    Gender         VARCHAR(10)  NOT NULL,
    AdmissionDate  DATE         NOT NULL,
    Ailment        VARCHAR(255) NOT NULL,
    AssignedDoctor VARCHAR(100) NOT NULL
);

-- Optional sample data
INSERT INTO Patients (PatientName, Age, Gender, AdmissionDate, Ailment, AssignedDoctor) VALUES
('Ravi Kumar',   45, 'Male',   '2025-01-10', 'Diabetes',       'Dr. Sharma'),
('Anita Rao',    32, 'Female', '2025-01-12', 'Migraine',       'Dr. Mehta'),
('Suresh Nayak', 60, 'Male',   '2025-02-03', 'Hypertension',   'Dr. Sharma'),
('Priya Shetty', 8,  'Female', '2025-02-15', 'Viral Fever',    'Dr. Iyer'),
('Imran Khan',   27, 'Male',   '2025-03-01', 'Fracture - Arm', 'Dr. Mehta');
