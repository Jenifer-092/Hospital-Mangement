package com.example.hospitalmanagement;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:testdb;DB_CLOSE_DELAY=-1",
        "spring.jpa.show-sql=false"
})
class PatientApiTest {

    @Autowired
    private MockMvc mvc;

    private String json(String name, int age, String gender, String ailment, String doctor, String date) {
        return "{\"patientName\":\"" + name + "\",\"age\":" + age + ",\"gender\":\"" + gender
                + "\",\"admissionDate\":\"" + date + "\",\"ailment\":\"" + ailment
                + "\",\"assignedDoctor\":\"" + doctor + "\"}";
    }

    private int createPatient(String body) throws Exception {
        MvcResult r = mvc.perform(post("/api/v1/patients").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated()).andReturn();
        Matcher m = Pattern.compile("\"patientId\":(\\d+)").matcher(r.getResponse().getContentAsString());
        if (!m.find()) {
            throw new IllegalStateException("No patientId in response");
        }
        return Integer.parseInt(m.group(1));
    }

    @Test
    void createReturns201AndRetrieveReturns200() throws Exception {
        int id = createPatient(json("Ravi Kumar", 45, "Male", "Diabetes", "Dr. Sharma", "2025-01-10"));
        mvc.perform(get("/api/v1/patients/" + id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.patientName").value("Ravi Kumar"))
                .andExpect(jsonPath("$.gender").value("Male"));
        mvc.perform(get("/api/v1/patients")).andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(1)));
    }

    @Test
    void updateReturns200() throws Exception {
        int id = createPatient(json("Anita Rao", 32, "Female", "Migraine", "Dr. Mehta", "2025-01-12"));
        mvc.perform(put("/api/v1/patients/" + id).contentType(MediaType.APPLICATION_JSON)
                        .content(json("Anita Rao", 33, "Female", "Chronic Migraine", "Dr. Mehta", "2025-01-12")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.age").value(33))
                .andExpect(jsonPath("$.ailment").value("Chronic Migraine"));
    }

    @Test
    void deleteWithoutConfirmationReturns409AndKeepsPatient() throws Exception {
        int id = createPatient(json("Temp", 20, "Other", "Cold", "Dr. Iyer", "2025-02-01"));
        mvc.perform(delete("/api/v1/patients/" + id))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.confirmationRequired").value(true))
                .andExpect(jsonPath("$.patientId").value(id))
                .andExpect(jsonPath("$.patientName").value("Temp"))
                .andExpect(jsonPath("$.confirmEndpoint").value("/api/v1/patients/" + id + "?confirm=true"));
        mvc.perform(get("/api/v1/patients/" + id)).andExpect(status().isOk());
    }

    @Test
    void deleteWithConfirmationReturns204ThenGetReturns404() throws Exception {
        int id = createPatient(json("Temp", 20, "Other", "Cold", "Dr. Iyer", "2025-02-01"));
        mvc.perform(delete("/api/v1/patients/" + id).param("confirm", "true"))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/patients/" + id)).andExpect(status().isNotFound());
    }

    @Test
    void unknownIdReturns404() throws Exception {
        mvc.perform(get("/api/v1/patients/99999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").exists());
    }

    @Test
    void invalidAgeReturns400() throws Exception {
        mvc.perform(post("/api/v1/patients").contentType(MediaType.APPLICATION_JSON)
                        .content(json("Old", 150, "Male", "Flu", "Dr. A", "2025-01-01")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.details.age").exists());
    }

    @Test
    void blankNameAndInvalidGenderReturn400() throws Exception {
        mvc.perform(post("/api/v1/patients").contentType(MediaType.APPLICATION_JSON)
                        .content(json("", 30, "Robot", "Flu", "Dr. A", "2025-01-01")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.details.patientName").exists())
                .andExpect(jsonPath("$.details.gender").exists());
    }

    @Test
    void nameWithNumbersReturns400() throws Exception {
        mvc.perform(post("/api/v1/patients").contentType(MediaType.APPLICATION_JSON)
                        .content(json("Ravi123", 30, "Male", "Flu", "Dr. A", "2025-01-01")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.details.patientName").exists());
    }

    @Test
    void futureAdmissionDateReturns400() throws Exception {
        String future = LocalDate.now().plusDays(10).toString();
        mvc.perform(post("/api/v1/patients").contentType(MediaType.APPLICATION_JSON)
                        .content(json("Future", 30, "Male", "Flu", "Dr. A", future)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void reportEndpointsWork() throws Exception {
        createPatient(json("A", 30, "Male", "Viral Fever", "Dr. Sharma", "2025-01-05"));
        createPatient(json("B", 40, "Female", "Fracture", "Dr. Sharma", "2025-02-05"));
        createPatient(json("C", 50, "Other", "Fever", "Dr. Mehta", "2025-03-05"));

        mvc.perform(get("/api/v1/patients/reports/admissions?start=2025-01-01&end=2025-02-28"))
                .andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(2)));
        mvc.perform(get("/api/v1/patients/reports/ailment?ailment=fever"))
                .andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(2)));
        mvc.perform(get("/api/v1/patients/reports/doctor").param("doctor", "dr. sharma"))
                .andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(2)));
        mvc.perform(get("/api/v1/patients/reports/doctor-count"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[1].doctor").value("Dr. Sharma"))
                .andExpect(jsonPath("$[1].patientCount").value(2));
    }

    @Test
    void invalidDateRangeReturns400() throws Exception {
        mvc.perform(get("/api/v1/patients/reports/admissions?start=2025-05-01&end=2025-01-01"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void nonPositivePatientIdReturns400() throws Exception {
        mvc.perform(get("/api/v1/patients/0"))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/v1/patients/-3"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void customDiseaseAndAutoGeneratedPatientIdWork() throws Exception {
        String payload = "{\"patientId\":999,\"patientName\":\"Kiran Das\",\"age\":29,\"gender\":\"Male\","
                + "\"admissionDate\":\"2025-02-10\",\"ailment\":\"Chronic Sinusitis\",\"assignedDoctor\":\"Dr. Nair\"}";
        int id = createPatient(payload);
        mvc.perform(get("/api/v1/patients/" + id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.patientId").value(id))
                .andExpect(jsonPath("$.ailment").value("Chronic Sinusitis"))
                .andExpect(jsonPath("$.assignedDoctor").value("Dr. Nair"));
    }
}
