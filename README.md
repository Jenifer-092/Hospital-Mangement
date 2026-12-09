
## 🏥 Hospital Management System (Spring Boot + H2)

##📌 Project Overview

A beginner-friendly full-stack web application for managing hospital patient records.

Backend: Spring Boot REST API with an embedded, persistent H2 file database (no MySQL or other database installation required).
Frontend: HTML, CSS, Bootstrap 5, and Vanilla JavaScript using the Fetch API.

project live link: https://hospital-mangement-o0tq.onrender.com/#dashboard

✨ Features
Add, view, update, and delete patient records without refreshing the page.
Automatically generated unique PatientID.
Doctor selection dropdown across Add Patient, Edit Patient, and Reports.
Disease / Ailment dropdown with an Other option to enter a custom disease name.
Search patients by Patient ID with strict positive integer validation.
Filter patients by admission date range.
Search by disease / ailment using dropdown selection or custom keywords (case-insensitive).
Search patients by assigned doctor (case-insensitive).
Doctor-wise patient count and reporting.
Dashboard displaying:
Total Patients
Admitted Today
Number of Doctors
Recent Admissions
Frontend and backend validation with clear success and error messages.
🛠️ Technologies Used
Technology	Purpose
Java 21	Backend programming
Spring Boot 3.5.7	Backend application framework
Spring Web	REST API development
Spring Data JPA	Database operations
H2 Database	Embedded persistent database
Maven 3.9+	Dependency and build management
HTML5	Frontend structure
CSS3	Frontend styling
Bootstrap 5	Responsive user interface
JavaScript	Frontend functionality
Fetch API	Frontend-backend communication
JUnit 5	Backend testing
💻 Java Requirements

Before running the project, make sure you have the following installed:

JDK 21 – Check using java -version.
Maven 3.9+ – Alternatively, use Eclipse's built-in Maven.
Internet connection – Required for the initial Maven dependency download and Bootstrap resources loaded through a CDN.
📂 Project Structure


hospital-management-system

|

|-- src

|   |

|   |-- main

|   |   |

|   |   |-- java

|   |   |   |

|   |   |   |-- com

|   |   |       |

|   |   |       |-- hospital

|   |   |           |

|   |   |           |-- HospitalApplication.java

|   |   |           |

|   |   |           |-- controller

|   |   |           |   |-- PatientController.java

|   |   |           |

|   |   |           |-- service

|   |   |           |   |-- PatientService.java

|   |   |           |

|   |   |           |-- repository

|   |   |           |   |-- PatientRepository.java

|   |   |           |

|   |   |           |-- model

|   |   |               |-- Patient.java

|   |   |

|   |   |-- resources
|   |       |
|   |       |-- static
|   |       |   |
|   |       |   |-- index.html
|   |       |   |
|   |       |   |-- css
|   |       |   |   |-- style.css
|   |       |   |
|   |       |   |-- js
|   |       |       |-- script.js
|   |       |
|   |       |-- application.properties
|   |
|   |-- test
|       |
|       |-- java
|           |
|           |-- com
|               |
|               |-- hospital
|                   |-- HospitalApplicationTests.java
|
|-- pom.xml
|
|-- README.md


🔗 REST API Endpoints

The application uses Spring Boot REST APIs to perform patient management and reporting operations.

| HTTP Method | Endpoint | Description |
|-------------|----------|-------------|
| GET | `/api/patients` | Retrieve all patient records |
| GET | `/api/patients/{id}` | Retrieve a patient by Patient ID |
| POST | `/api/patients` | Add a new patient |
| PUT | `/api/patients/{id}` | Update existing patient details |
| DELETE | `/api/patients/{id}` | Delete a patient record |
| GET | `/api/patients/search` | Search and filter patient records |
| GET | `/api/reports/doctor-wise` | Retrieve doctor-wise patient counts |
Note: These endpoints represent the documented API design. Verify the exact endpoint paths and request parameters against your backend controller classes.



🗄️ Database Information

This project uses an embedded H2 file-based database with Spring Data JPA.

Advantages of H2 Database
No separate database installation required.
Lightweight and beginner-friendly.
Easy integration with Spring Boot.
Supports SQL and JPA operations.
File-based storage supports data persistence across application restarts when correctly configured.
🧪 Testing

JUnit 5 is used for backend testing.

Run the tests using:

bash
mvn test

🔮 Future Enhancements
User authentication and login system.
Role-based access for Admin, Doctors, and Receptionists.
Doctor appointment scheduling.
Patient billing and payment management.
Prescription management.
Patient discharge management.
PDF report generation.
Email and SMS notifications.
Advanced dashboard analytics.




<img width="1520" height="643" alt="Screenshot 2026-12-07 192352" src="https://github.com/user-attachments/assets/e75afb28-4a42-428a-a8d4-fb89ad7f4ffc" />






<img width="1518" height="642" alt="Screenshot 2026-12-07 192331" src="https://github.com/user-attachments/assets/c223e552-569e-4d41-ba39-ded9278379af" />



<img width="1516" height="648" alt="Screenshot 2026-12-07 192316" src="https://github.com/user-attachments/assets/d4d35906-8dd1-417f-a6a0-e7f4b252154a" />



