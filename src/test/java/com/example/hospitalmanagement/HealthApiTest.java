package com.example.hospitalmanagement;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:healthdb;DB_CLOSE_DELAY=-1",
        "spring.jpa.show-sql=false"
})
class HealthApiTest {

    @Autowired
    private MockMvc mvc;

    @Test
    void healthReportsUpAndConnected() throws Exception {
        mvc.perform(get("/api/v1/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.database.connected").value(true));
    }

    @Test
    void seedAddsThreePatientsOnlyOnce() throws Exception {
        mvc.perform(get("/api/v1/health/seed"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.patientCount").value(3));
        mvc.perform(get("/api/v1/health/seed"))
                .andExpect(jsonPath("$.message").value("Table already has data - nothing added"));
    }
}
