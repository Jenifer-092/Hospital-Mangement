package com.example.hospitalmanagement.repository;

import com.example.hospitalmanagement.entity.Patient;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface PatientRepository extends JpaRepository<Patient, Integer> {

    List<Patient> findByAdmissionDateBetween(LocalDate startDate, LocalDate endDate);

    List<Patient> findByAilmentContainingIgnoreCase(String ailment);

    List<Patient> findByAssignedDoctorIgnoreCase(String doctorName);

    /** Each row: [doctorName (String), patientCount (Long)] */
    @Query("SELECT p.assignedDoctor, COUNT(p) FROM Patient p GROUP BY p.assignedDoctor ORDER BY p.assignedDoctor")
    List<Object[]> countPatientsGroupedByDoctor();
}
