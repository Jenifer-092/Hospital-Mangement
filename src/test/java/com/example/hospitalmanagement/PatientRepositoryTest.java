package com.example.hospitalmanagement;

import com.example.hospitalmanagement.entity.Patient;
import com.example.hospitalmanagement.repository.PatientRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;

import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DataJpaTest
class PatientRepositoryTest {

    @Autowired
    private PatientRepository repository;

    private Patient make(String name, String ailment, String doctor, LocalDate date) {
        Patient p = new Patient();
        p.setPatientName(name);
        p.setAge(40);
        p.setGender("Male");
        p.setAdmissionDate(date);
        p.setAilment(ailment);
        p.setAssignedDoctor(doctor);
        return repository.save(p);
    }

    @Test
    void createAndRetrievePatient() {
        Patient saved = make("Ravi Kumar", "Diabetes", "Dr. Sharma", LocalDate.of(2025, 1, 10));
        assertNotNull(saved.getPatientId());
        Patient found = repository.findById(saved.getPatientId()).orElseThrow();
        assertEquals("Ravi Kumar", found.getPatientName());
        assertEquals("Dr. Sharma", found.getAssignedDoctor());
    }

    @Test
    void updatePatient() {
        Patient saved = make("Anita Rao", "Migraine", "Dr. Mehta", LocalDate.of(2025, 1, 12));
        saved.setAilment("Severe Migraine");
        repository.saveAndFlush(saved);
        assertEquals("Severe Migraine", repository.findById(saved.getPatientId()).orElseThrow().getAilment());
    }

    @Test
    void deletePatient() {
        Patient saved = make("Temp Patient", "Cold", "Dr. Iyer", LocalDate.of(2025, 2, 1));
        repository.deleteById(saved.getPatientId());
        assertFalse(repository.findById(saved.getPatientId()).isPresent());
    }

    @Test
    void admissionDateRangeQuery() {
        make("A", "Flu", "Dr. A", LocalDate.of(2025, 1, 5));
        make("B", "Flu", "Dr. A", LocalDate.of(2025, 2, 5));
        make("C", "Flu", "Dr. A", LocalDate.of(2025, 3, 5));
        List<Patient> result = repository.findByAdmissionDateBetween(
                LocalDate.of(2025, 1, 1), LocalDate.of(2025, 2, 28));
        assertEquals(2, result.size());
    }

    @Test
    void ailmentQueryIsPartialAndCaseInsensitive() {
        make("A", "Viral Fever", "Dr. A", LocalDate.of(2025, 1, 5));
        make("B", "Fracture", "Dr. B", LocalDate.of(2025, 1, 6));
        List<Patient> result = repository.findByAilmentContainingIgnoreCase("fever");
        assertEquals(1, result.size());
        assertEquals("Viral Fever", result.get(0).getAilment());
    }

    @Test
    void doctorQueryIsCaseInsensitive() {
        make("A", "Flu", "Dr. Sharma", LocalDate.of(2025, 1, 5));
        make("B", "Flu", "Dr. Mehta", LocalDate.of(2025, 1, 6));
        assertEquals(1, repository.findByAssignedDoctorIgnoreCase("dr. sharma").size());
    }

    @Test
    void doctorWiseCount() {
        make("A", "Flu", "Dr. Sharma", LocalDate.of(2025, 1, 5));
        make("B", "Flu", "Dr. Sharma", LocalDate.of(2025, 1, 6));
        make("C", "Flu", "Dr. Mehta", LocalDate.of(2025, 1, 7));
        List<Object[]> rows = repository.countPatientsGroupedByDoctor();
        assertEquals(2, rows.size());
        assertEquals("Dr. Mehta", rows.get(0)[0]);
        assertEquals(1L, ((Number) rows.get(0)[1]).longValue());
        assertEquals(2L, ((Number) rows.get(1)[1]).longValue());
        assertTrue(rows.get(1)[0].equals("Dr. Sharma"));
    }
}
