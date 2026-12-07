package com.example.hospitalmanagement.exception;

public class DeleteConfirmationRequiredException extends RuntimeException {

    private final Integer patientId;
    private final String patientName;

    public DeleteConfirmationRequiredException(Integer patientId, String patientName) {
        super("Confirmation required before deleting Patient ID " + patientId
                + " (" + patientName + "). Resend the DELETE request with ?confirm=true to confirm.");
        this.patientId = patientId;
        this.patientName = patientName;
    }

    public Integer getPatientId() {
        return patientId;
    }

    public String getPatientName() {
        return patientName;
    }
}
