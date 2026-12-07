package com.example.hospitalmanagement.service;

import com.example.hospitalmanagement.dto.PatientDTO;
import com.example.hospitalmanagement.entity.Patient;
import com.example.hospitalmanagement.exception.DeleteConfirmationRequiredException;
import com.example.hospitalmanagement.exception.ResourceNotFoundException;
import com.example.hospitalmanagement.repository.PatientRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@Transactional
public class PatientServiceImpl implements PatientService {

    private final PatientRepository repository;

    public PatientServiceImpl(PatientRepository repository) {
        this.repository = repository;
    }

    @Override
    public PatientDTO addPatient(PatientDTO dto) {
        validate(dto);
        Patient patient = new Patient();
        copyToEntity(dto, patient);
        return toDto(repository.save(patient));
    }

    @Override
    @Transactional(readOnly = true)
    public List<PatientDTO> getAllPatients() {
        return toDtoList(repository.findAll(Sort.by(Sort.Direction.ASC, "patientId")));
    }

    @Override
    @Transactional(readOnly = true)
    public PatientDTO getPatientById(Integer patientId) {
        return toDto(findOrThrow(patientId));
    }

    @Override
    public PatientDTO updatePatient(Integer patientId, PatientDTO dto) {
        validate(dto);
        Patient existing = findOrThrow(patientId);
        copyToEntity(dto, existing);
        return toDto(repository.save(existing));
    }

    @Override
    public void deletePatient(Integer patientId, boolean confirmed) {
        Patient existing = findOrThrow(patientId);
        if (!confirmed) {
            throw new DeleteConfirmationRequiredException(existing.getPatientId(), existing.getPatientName());
        }
        repository.delete(existing);
    }

    @Override
    @Transactional(readOnly = true)
    public List<PatientDTO> getPatientsByAdmissionDateRange(LocalDate start, LocalDate end) {
        if (start == null || end == null) {
            throw new IllegalArgumentException("Both start and end dates are required");
        }
        if (start.isAfter(end)) {
            throw new IllegalArgumentException("Start date must not be after end date");
        }
        return toDtoList(repository.findByAdmissionDateBetween(start, end));
    }

    @Override
    @Transactional(readOnly = true)
    public List<PatientDTO> searchByAilment(String ailment) {
        if (ailment == null || ailment.isBlank()) {
            throw new IllegalArgumentException("Ailment search text cannot be empty");
        }
        return toDtoList(repository.findByAilmentContainingIgnoreCase(ailment.trim()));
    }

    @Override
    @Transactional(readOnly = true)
    public List<PatientDTO> searchByDoctor(String doctor) {
        if (doctor == null || doctor.isBlank()) {
            throw new IllegalArgumentException("Doctor name cannot be empty");
        }
        return toDtoList(repository.findByAssignedDoctorIgnoreCase(doctor.trim()));
    }

    @Override
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getDoctorWisePatientCount() {
        List<Map<String, Object>> result = new ArrayList<>();
        for (Object[] row : repository.countPatientsGroupedByDoctor()) {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("doctor", row[0]);
            item.put("patientCount", row[1]);
            result.add(item);
        }
        return result;
    }

    // ---------- helpers ----------

    private Patient findOrThrow(Integer id) {
        if (id == null || id < 1) {
            throw new IllegalArgumentException("Patient ID must be a positive number");
        }
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found with Patient ID " + id));
    }

    private void validate(PatientDTO dto) {
        if (dto == null) {
            throw new IllegalArgumentException("Patient details are required");
        }
        if (isBlank(dto.getPatientName())) {
            throw new IllegalArgumentException("Patient name cannot be empty");
        }
        if (dto.getAge() == null || dto.getAge() < 0 || dto.getAge() > 120) {
            throw new IllegalArgumentException("Patient age must be between 0 and 120");
        }
        if (normalizeGender(dto.getGender()) == null) {
            throw new IllegalArgumentException("Gender must be Male, Female or Other");
        }
        if (isBlank(dto.getAilment())) {
            throw new IllegalArgumentException("Ailment cannot be empty");
        }
        if (isBlank(dto.getAssignedDoctor())) {
            throw new IllegalArgumentException("Assigned doctor cannot be empty");
        }
        if (dto.getAdmissionDate() == null) {
            throw new IllegalArgumentException("Admission date is required");
        }
        if (dto.getAdmissionDate().isAfter(LocalDate.now())) {
            throw new IllegalArgumentException("Admission date cannot be in the future");
        }
    }

    private boolean isBlank(String s) {
        return s == null || s.isBlank();
    }

    private String normalizeGender(String gender) {
        if (gender == null) {
            return null;
        }
        switch (gender.trim().toLowerCase()) {
            case "male": return "Male";
            case "female": return "Female";
            case "other": return "Other";
            default: return null;
        }
    }

    private void copyToEntity(PatientDTO dto, Patient patient) {
        patient.setPatientName(dto.getPatientName().trim());
        patient.setAge(dto.getAge());
        patient.setGender(normalizeGender(dto.getGender()));
        patient.setAdmissionDate(dto.getAdmissionDate());
        patient.setAilment(dto.getAilment().trim());
        patient.setAssignedDoctor(dto.getAssignedDoctor().trim());
    }

    private PatientDTO toDto(Patient p) {
        PatientDTO dto = new PatientDTO();
        dto.setPatientId(p.getPatientId());
        dto.setPatientName(p.getPatientName());
        dto.setAge(p.getAge());
        dto.setGender(p.getGender());
        dto.setAdmissionDate(p.getAdmissionDate());
        dto.setAilment(p.getAilment());
        dto.setAssignedDoctor(p.getAssignedDoctor());
        return dto;
    }

    private List<PatientDTO> toDtoList(List<Patient> patients) {
        List<PatientDTO> list = new ArrayList<>();
        for (Patient p : patients) {
            list.add(toDto(p));
        }
        return list;
    }
}
