package com.example.hospitalmanagement.service;

import com.example.hospitalmanagement.dto.PatientDTO;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public interface PatientService {

    PatientDTO addPatient(PatientDTO dto);

    List<PatientDTO> getAllPatients();

    PatientDTO getPatientById(Integer patientId);

    PatientDTO updatePatient(Integer patientId, PatientDTO dto);

    void deletePatient(Integer patientId, boolean confirmed);

    List<PatientDTO> getPatientsByAdmissionDateRange(LocalDate start, LocalDate end);

    List<PatientDTO> searchByAilment(String ailment);

    List<PatientDTO> searchByDoctor(String doctor);

    List<Map<String, Object>> getDoctorWisePatientCount();
}
