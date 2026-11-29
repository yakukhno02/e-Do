package com.edo;

import com.edo.dto.request.GoalUpsertRequest;
import com.edo.dto.request.LoginRequest;
import com.edo.dto.request.PomodoroStartRequest;
import com.edo.dto.request.RegisterRequest;
import com.edo.dto.request.RoomCreateRequest;
import com.edo.dto.request.RoomJoinRequest;
import com.edo.dto.request.TaskRequest;
import com.edo.dto.request.UpdateProfileRequest;
import com.edo.dto.request.UpdateTaskStatusRequest;
import com.edo.enums.GoalPeriod;
import com.edo.enums.GoalType;
import com.edo.enums.TaskPriority;
import com.edo.enums.TaskStatus;
import com.edo.repository.PasswordResetTokenRepository;
import com.edo.repository.PomodoroSessionRepository;
import com.edo.repository.ProductivityGoalRepository;
import com.edo.repository.RoomParticipantRepository;
import com.edo.repository.RoomRepository;
import com.edo.repository.TaskRepository;
import com.edo.repository.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class SystemE2eAndNfrTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private PasswordResetTokenRepository passwordResetTokenRepository;

    @Autowired
    private PomodoroSessionRepository pomodoroSessionRepository;

    @Autowired
    private ProductivityGoalRepository productivityGoalRepository;

    @Autowired
    private RoomParticipantRepository roomParticipantRepository;

    @Autowired
    private RoomRepository roomRepository;

    @Autowired
    private TaskRepository taskRepository;

    @Autowired
    private UserRepository userRepository;

    @BeforeEach
    @AfterEach
    void cleanDatabase() {
        pomodoroSessionRepository.deleteAll();
        roomParticipantRepository.deleteAll();
        roomRepository.deleteAll();
        taskRepository.deleteAll();
        productivityGoalRepository.deleteAll();
        passwordResetTokenRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    @DisplayName("E2E + NFR: Full end-user journey across Auth, Tasks, Pomodoro, Shared Rooms, Stats, Goals and RBAC")
    void fullSystemEndToEndJourneyAndNfrChecks() throws Exception {
        List<Long> latenciesMs = new ArrayList<>();

        // 1. NFR-05: Unauthenticated access to protected resource -> 401
        mockMvc.perform(get("/api/v1/tasks"))
                .andExpect(status().isUnauthorized());

        // 2. FR-02: Register User 1 (Nazar) & Login (FR-03)
        RegisterRequest reg1 = new RegisterRequest();
        reg1.setName("Назар Цебринський");
        reg1.setUsername("nazar_e2e");
        reg1.setEmail("nazar_e2e@example.com");
        reg1.setPassword("StrongPass123!");
        reg1.setPasswordConfirm("StrongPass123!");

        long t0 = System.nanoTime();
        MvcResult regResult = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(reg1)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andReturn();
        latenciesMs.add(Duration.ofNanos(System.nanoTime() - t0).toMillis());

        // Login with User 1
        LoginRequest login1 = new LoginRequest();
        login1.setEmail("nazar_e2e@example.com");
        login1.setPassword("StrongPass123!");

        t0 = System.nanoTime();
        MvcResult loginResult = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(login1)))
                .andExpect(status().isOk())
                .andReturn();
        latenciesMs.add(Duration.ofNanos(System.nanoTime() - t0).toMillis());

        String token1 = objectMapper.readTree(loginResult.getResponse().getContentAsString()).get("token").asText();
        assertNotNull(token1);

        // Register User 2 (Maria) for isolation & shared room join checks
        RegisterRequest reg2 = new RegisterRequest();
        reg2.setName("Марія Якухно");
        reg2.setUsername("maria_e2e");
        reg2.setEmail("maria_e2e@example.com");
        reg2.setPassword("StrongPass123!");
        reg2.setPasswordConfirm("StrongPass123!");

        MvcResult reg2Result = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(reg2)))
                .andExpect(status().isCreated())
                .andReturn();
        String token2 = objectMapper.readTree(reg2Result.getResponse().getContentAsString()).get("token").asText();

        // 3. FR-07 & FR-08: Get and Update Profile
        UpdateProfileRequest updateProfile = new UpdateProfileRequest();
        updateProfile.setName("Назар Оновлений");
        updateProfile.setUsername("nazar_e2e_upd");

        t0 = System.nanoTime();
        mockMvc.perform(put("/api/v1/users/me")
                        .header("Authorization", "Bearer " + token1)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateProfile)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Назар Оновлений"))
                .andExpect(jsonPath("$.username").value("nazar_e2e_upd"));
        latenciesMs.add(Duration.ofNanos(System.nanoTime() - t0).toMillis());

        // 4. FR-09..FR-15 & NFR-06: Task CRUD + Filter + Data Isolation
        TaskRequest createTask = new TaskRequest(
                "E2E Тестове завдання",
                "Перевірка повного циклу",
                Instant.now().plusSeconds(86400),
                TaskStatus.TODO,
                TaskPriority.HIGH
        );

        t0 = System.nanoTime();
        MvcResult taskCreateRes = mockMvc.perform(post("/api/v1/tasks")
                        .header("Authorization", "Bearer " + token1)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createTask)))
                .andExpect(status().isCreated())
                .andReturn();
        latenciesMs.add(Duration.ofNanos(System.nanoTime() - t0).toMillis());
        String taskId = objectMapper.readTree(taskCreateRes.getResponse().getContentAsString()).get("id").asText();

        // NFR-06: User 2 cannot access User 1's task (404 Not Found)
        mockMvc.perform(get("/api/v1/tasks/" + taskId)
                        .header("Authorization", "Bearer " + token2))
                .andExpect(status().isNotFound());

        // Quick status update (FR-14)
        UpdateTaskStatusRequest statusReq = new UpdateTaskStatusRequest(TaskStatus.IN_PROGRESS);
        mockMvc.perform(patch("/api/v1/tasks/" + taskId + "/status")
                        .header("Authorization", "Bearer " + token1)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(statusReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"));

        // Filter tasks (FR-15)
        mockMvc.perform(get("/api/v1/tasks?status=IN_PROGRESS&priority=HIGH")
                        .header("Authorization", "Bearer " + token1))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(taskId));

        // 5. FR-17 & FR-20: Individual Pomodoro Start & Cancel
        PomodoroStartRequest pomoReq = new PomodoroStartRequest();
        pomoReq.setDurationMinutes(25);
        pomoReq.setBreakDurationMinutes(5);

        t0 = System.nanoTime();
        MvcResult pomoStartRes = mockMvc.perform(post("/api/v1/pomodoro/start")
                        .header("Authorization", "Bearer " + token1)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(pomoReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"))
                .andReturn();
        latenciesMs.add(Duration.ofNanos(System.nanoTime() - t0).toMillis());
        String sessionId = objectMapper.readTree(pomoStartRes.getResponse().getContentAsString()).get("sessionId").asText();

        mockMvc.perform(post("/api/v1/pomodoro/" + sessionId + "/cancel")
                        .header("Authorization", "Bearer " + token1))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));

        // 6. FR-22..FR-32 & NFR-03: Shared Room Lifecycle + Sync Precision
        RoomCreateRequest roomReq = new RoomCreateRequest();
        roomReq.setName("E2E Study Room");
        roomReq.setPomodoroDuration(25);
        roomReq.setBreakDuration(5);

        t0 = System.nanoTime();
        MvcResult roomCreateRes = mockMvc.perform(post("/api/v1/rooms")
                        .header("Authorization", "Bearer " + token1)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(roomReq)))
                .andExpect(status().isCreated())
                .andReturn();
        latenciesMs.add(Duration.ofNanos(System.nanoTime() - t0).toMillis());

        JsonNode roomNode = objectMapper.readTree(roomCreateRes.getResponse().getContentAsString());
        String roomId = roomNode.get("id").asText();
        String roomCode = roomNode.get("code").asText();
        assertEquals(6, roomCode.length());

        // User 2 joins via code (FR-24)
        RoomJoinRequest joinReq = new RoomJoinRequest();
        joinReq.setCode(roomCode);
        mockMvc.perform(post("/api/v1/rooms/join")
                        .header("Authorization", "Bearer " + token2)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(joinReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.participants.length()").value(2));

        // Start shared room session (FR-28) & Verify NFR-03 Sync Accuracy <= 2000ms
        MvcResult startRoomRes = mockMvc.perform(post("/api/v1/rooms/" + roomId + "/start")
                        .header("Authorization", "Bearer " + token1))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"))
                .andReturn();

        JsonNode startedNode = objectMapper.readTree(startRoomRes.getResponse().getContentAsString());
        Instant sessionStart = Instant.parse(startedNode.get("currentSessionStart").asText());
        Instant serverTime = Instant.parse(startedNode.get("serverTime").asText());
        long syncDriftMs = Math.abs(Duration.between(sessionStart, serverTime).toMillis());
        assertTrue(syncDriftMs <= 2000, "NFR-03 sync drift must be <= 2000ms, got: " + syncDriftMs);

        // Stop and Leave room (FR-31, FR-32)
        mockMvc.perform(post("/api/v1/rooms/" + roomId + "/stop")
                        .header("Authorization", "Bearer " + token1))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("FINISHED"));

        mockMvc.perform(post("/api/v1/rooms/" + roomId + "/leave")
                        .header("Authorization", "Bearer " + token2))
                .andExpect(status().isOk());

        // 7. FR-35..FR-41: Statistics Summary, Session History, Goals
        mockMvc.perform(get("/api/v1/statistics/summary")
                        .header("Authorization", "Bearer " + token1))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalCompletedPomodoros").isNumber());

        mockMvc.perform(get("/api/v1/pomodoro/sessions?page=0&size=20")
                        .header("Authorization", "Bearer " + token1))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray());

        GoalUpsertRequest goalReq = new GoalUpsertRequest(GoalPeriod.DAILY, GoalType.POMODORO_COUNT, 8);
        mockMvc.perform(post("/api/v1/goals")
                        .header("Authorization", "Bearer " + token1)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(goalReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.targetValue").value(8));

        // 8. NFR-07: Non-admin user cannot access /api/v1/admin/** -> 403 Forbidden
        mockMvc.perform(get("/api/v1/admin/users")
                        .header("Authorization", "Bearer " + token1))
                .andExpect(status().isForbidden());

        // Delete task cleanup (FR-13)
        mockMvc.perform(delete("/api/v1/tasks/" + taskId)
                        .header("Authorization", "Bearer " + token1))
                .andExpect(status().isNoContent());

        // NFR-01: Assert every measured API call responded in <= 2000 ms
        long maxLatency = latenciesMs.stream().mapToLong(Long::longValue).max().orElse(0);
        double avgLatency = latenciesMs.stream().mapToLong(Long::longValue).average().orElse(0);
        long usedHeapMb = (Runtime.getRuntime().totalMemory() - Runtime.getRuntime().freeMemory()) / (1024 * 1024);

        System.out.printf("[NFR METRICS] Max API latency: %d ms | Avg API latency: %.1f ms | Sync drift: %d ms | Used Heap: %d MB%n",
                maxLatency, avgLatency, syncDriftMs, usedHeapMb);

        assertTrue(maxLatency <= 2000, "NFR-01 violated: max latency was " + maxLatency + "ms");
        assertNotNull(regResult);
    }
}
