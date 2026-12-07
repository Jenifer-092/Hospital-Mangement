package com.example.hospitalmanagement.controller;

import com.example.hospitalmanagement.dto.PatientDTO;
import com.example.hospitalmanagement.service.PatientService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/patients")
public class PatientController {

    private final PatientService service;

    public PatientController(PatientService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<PatientDTO> addPatient(@Valid @RequestBody PatientDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.addPatient(dto));
    }

    @GetMapping
    public ResponseEntity<List<PatientDTO>> getAllPatients() {
        return ResponseEntity.ok(service.getAllPatients());
    }

    @GetMapping("/{patientId}")
    public ResponseEntity<PatientDTO> getPatientById(@PathVariable Integer patientId) {
        return ResponseEntity.ok(service.getPatientById(patientId));
    }

    @PutMapping("/{patientId}")
    public ResponseEntity<PatientDTO> updatePatient(@PathVariable Integer patientId,
                                                    @Valid @RequestBody PatientDTO dto) {
        return ResponseEntity.ok(service.updatePatient(patientId, dto));
    }

    @DeleteMapping("/{patientId}")
    public ResponseEntity<Void> deletePatient(
            @PathVariable Integer patientId,
            @RequestParam(name = "confirm", defaultValue = "false") boolean confirm) {
        service.deletePatient(patientId, confirm);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/reports/admissions")
    public ResponseEntity<List<PatientDTO>> admissionReport(
            @RequestParam("start") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate start,
            @RequestParam("end") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate end) {
        return ResponseEntity.ok(service.getPatientsByAdmissionDateRange(start, end));
    }

    @GetMapping("/reports/ailment")
    public ResponseEntity<List<PatientDTO>> ailmentReport(@RequestParam("ailment") String ailment) {
        return ResponseEntity.ok(service.searchByAilment(ailment));
    }

    @GetMapping("/reports/doctor")
    public ResponseEntity<List<PatientDTO>> doctorReport(@RequestParam("doctor") String doctor) {
        return ResponseEntity.ok(service.searchByDoctor(doctor));
    }

    @GetMapping("/reports/doctor-count")
    public ResponseEntity<List<Map<String, Object>>> doctorCount() {
        return ResponseEntity.ok(service.getDoctorWisePatientCount());
    }
}
