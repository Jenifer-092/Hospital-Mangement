package com.example.hospitalmanagement.controller;

import com.example.hospitalmanagement.dto.PatientDTO;
import com.example.hospitalmanagement.service.PatientService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import javax.sql.DataSource;
import java.sql.Connection;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Simple endpoints to verify the application in a browser.
 *   http://localhost:8082/api/v1/health       -> app + database status
 *   http://localhost:8082/api/v1/health/seed  -> adds 3 sample patients (only if the table is empty)
 */
@RestController
@RequestMapping("/api/v1/health")
public class HealthController {

    private final DataSource dataSource;
    private final PatientService service;

    public HealthController(DataSource dataSource, PatientService service) {
        this.dataSource = dataSource;
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> health(HttpServletRequest request) {
        String base = request.getScheme() + "://" + request.getServerName() + ":" + request.getServerPort();
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("application", "HospitalManagementSystem");
        body.put("status", "UP");
        body.put("time", LocalDateTime.now().toString());

        Map<String, Object> db = new LinkedHashMap<>();
        try (Connection c = dataSource.getConnection()) {
            db.put("connected", c.isValid(2));
            db.put("product", c.getMetaData().getDatabaseProductName());
            db.put("version", c.getMetaData().getDatabaseProductVersion());
            db.put("url", c.getMetaData().getURL());
            db.put("patientCount", service.getAllPatients().size());
        } catch (Exception e) {
            body.put("status", "DOWN");
            db.put("connected", false);
            db.put("error", e.getMessage());
        }
        body.put("database", db);

        Map<String, String> links = new LinkedHashMap<>();
        links.put("dashboard", base + "/");
        links.put("allPatients", base + "/api/v1/patients");
        links.put("patientById", base + "/api/v1/patients/1");
        links.put("admissionReport", base + "/api/v1/patients/reports/admissions?start=2020-01-01&end=2030-12-31");
        links.put("ailmentReport", base + "/api/v1/patients/reports/ailment?ailment=fever");
        links.put("doctorReport", base + "/api/v1/patients/reports/doctor?doctor=Dr.%20Sharma");
        links.put("doctorCount", base + "/api/v1/patients/reports/doctor-count");
        links.put("seedSampleData", base + "/api/v1/health/seed");
        links.put("h2Console", base + "/h2-console");
        body.put("tryTheseInBrowser", links);

        return ResponseEntity.status("UP".equals(body.get("status")) ? 200 : 503).body(body);
    }

    @GetMapping("/seed")
    public ResponseEntity<Map<String, Object>> seed() {
        Map<String, Object> body = new LinkedHashMap<>();
        if (!service.getAllPatients().isEmpty()) {
            body.put("message", "Table already has data - nothing added");
            body.put("patientCount", service.getAllPatients().size());
            return ResponseEntity.ok(body);
        }
        LocalDate today = LocalDate.now();
        add("Ravi Kumar", 45, "Male", today.minusDays(10), "Diabetes", "Dr. Sharma");
        add("Anita Rao", 32, "Female", today.minusDays(3), "Migraine", "Dr. Mehta");
        add("Priya Shetty", 8, "Female", today, "Viral Fever", "Dr. Sharma");
        List<PatientDTO> all = service.getAllPatients();
        body.put("message", "3 sample patients added");
        body.put("patientCount", all.size());
        body.put("next", "Open /api/v1/patients");
        return ResponseEntity.ok(body);
    }

    private void add(String name, int age, String gender, LocalDate date, String ailment, String doctor) {
        PatientDTO dto = new PatientDTO();
        dto.setPatientName(name);
        dto.setAge(age);
        dto.setGender(gender);
        dto.setAdmissionDate(date);
        dto.setAilment(ailment);
        dto.setAssignedDoctor(doctor);
        service.addPatient(dto);
    }
}
