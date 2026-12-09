# Hospital Management System (Spring Boot + H2)

## Project Overview
A beginner-friendly full-stack web application for managing hospital patient records.
Backend: Spring Boot REST API with an embedded, **persistent H2 file database** (no MySQL or other install needed).
Frontend: HTML, CSS, Bootstrap 5 and vanilla JavaScript using the Fetch API.

project live link: https://hospital-mangement-o0tq.onrender.com/#dashboard



## Features
- Add, view, update and delete patients (no page refresh) with auto-generated `PatientID`
- Doctor selection dropdown across Add Patient, Edit Patient, and Reports
- Disease / Ailment dropdown with an **Other** option to enter a custom disease name when not listed
- Search patient by Patient ID (with strict positive integer validation)
- Filter by admission date range
- Search by disease / ailment (dropdown or custom keyword, case-insensitive)
- Search by assigned doctor (dropdown, case-insensitive)
- Doctor-wise patient count
- Dashboard: Total Patients, Admitted Today, Number of Doctors, Recent Admissions
- Backend and frontend validation with clear messages

## Technology	Purpose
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

## Java Requirements
- JDK 21 (check with `java -version`)
- Maven 3.9+ (or Eclipse's built-in Maven)
- Internet access for the first Maven build (dependencies) and for Bootstrap (loaded from a CDN)


 ## hospital-management-system/
│
├── src/
│   ├── main/
│   │   ├── java/
│   │   │   └── com/
│   │   │       └── hospital/
│   │   │           ├── controller/
│   │   │           ├── service/
│   │   │           ├── repository/
│   │   │           ├── model/
│   │   │           └── HospitalApplication.java
│   │   │
│   │   └── resources/
│   │       ├── static/
│   │       │   ├── index.html
│   │       │   ├── css/
│   │       │   └── js/
│   │       │
│   │       └── application.properties
│   │
│   └── test/
│       └── java/
│
├── pom.xml
└── README.md

## REST API Endpoints

HTTP Method	Endpoint	Description
GET	/api/patients	Retrieve all patients
GET	/api/patients/{id}	Retrieve patient by ID
POST	/api/patients	Add a new patient
PUT	/api/patients/{id}	Update patient details
DELETE	/api/patients/{id}	Delete a patient
GET	/api/patients/search	Search and filter patients
GET	/api/reports/doctor-wise	Retrieve doctor-wise patient counts




<img width="1520" height="643" alt="Screenshot 2026-12-07 192352" src="https://github.com/user-attachments/assets/e75afb28-4a42-428a-a8d4-fb89ad7f4ffc" />






<img width="1518" height="642" alt="Screenshot 2026-12-07 192331" src="https://github.com/user-attachments/assets/c223e552-569e-4d41-ba39-ded9278379af" />



<img width="1516" height="648" alt="Screenshot 2026-12-07 192316" src="https://github.com/user-attachments/assets/d4d35906-8dd1-417f-a6a0-e7f4b252154a" />



