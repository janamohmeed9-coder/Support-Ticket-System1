package com.tranning.support_ticket_system;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.time.LocalDate;

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class SupportTicketSystemApplicationTests {

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private ObjectMapper objectMapper;

	@Test
	void contextLoads() {
	}

	@Test
	void lookupEndpointsReturnSeededData() throws Exception {
		mockMvc.perform(get("/api/categories"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(3)))
				.andExpect(jsonPath("$[*].name", hasItem("BUG")))
				.andExpect(jsonPath("$[*].name", hasItem("ENHANCEMENT")))
				.andExpect(jsonPath("$[*].name", hasItem("SECURITY")));

		mockMvc.perform(get("/api/priorities"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(3)))
				.andExpect(jsonPath("$[*].name", hasItem("LOW")))
				.andExpect(jsonPath("$[*].name", hasItem("MEDIUM")))
				.andExpect(jsonPath("$[*].name", hasItem("HIGH")));
	}

	@Test
	void authSignupLoginAndTicketCrudWithRequesterUserAndPriorityWork() throws Exception {
		// 1. Sign up two users
		MvcResult signup1 = mockMvc.perform(post("/api/auth/signup")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
								  "email": "Alice@Example.com",
								  "password": "password123"
								}
								"""))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.userId").isNumber())
				.andExpect(jsonPath("$.email").value("alice@example.com"))
				.andReturn();
		long aliceId = objectMapper.readTree(signup1.getResponse().getContentAsString()).get("userId").asLong();

		// Duplicate signup -> 409 Conflict
		mockMvc.perform(post("/api/auth/signup")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
								  "email": "alice@example.com",
								  "password": "password123"
								}
								"""))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.message").value("An account with this email already exists"));

		// Wrong password login -> 401 Unauthorized
		mockMvc.perform(post("/api/auth/login")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
								  "email": "alice@example.com",
								  "password": "wrongpassword"
								}
								"""))
				.andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.message").value("Invalid email or password"));

		// Valid login -> 200 OK
		mockMvc.perform(post("/api/auth/login")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
								  "email": "ALICE@example.com",
								  "password": "password123"
								}
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.userId").value(aliceId))
				.andExpect(jsonPath("$.email").value("alice@example.com"));

		MvcResult signup2 = mockMvc.perform(post("/api/auth/signup")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
								  "email": "bob@example.com",
								  "password": "password456"
								}
								"""))
				.andExpect(status().isCreated())
				.andReturn();
		long bobId = objectMapper.readTree(signup2.getResponse().getContentAsString()).get("userId").asLong();

		// 2. Validation error check on tickets
		mockMvc.perform(post("/api/tickets")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
								  "title": "ab",
								  "description": "short",
								  "requesterEmail": "invalid-email",
								  "priorityId": null,
								  "categoryId": null
								}
								"""))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.title").exists())
				.andExpect(jsonPath("$.description").exists())
				.andExpect(jsonPath("$.requesterEmail").exists())
				.andExpect(jsonPath("$.priorityId").exists())
				.andExpect(jsonPath("$.categoryId").exists());

		// Fetch seeded priorities & categories
		MvcResult prioritiesResult = mockMvc.perform(get("/api/priorities"))
				.andExpect(status().isOk())
				.andReturn();
		JsonNode priorities = objectMapper.readTree(prioritiesResult.getResponse().getContentAsString());
		long lowPriorityId = priorities.get(0).get("id").asLong();
		long highPriorityId = priorities.get(priorities.size() - 1).get("id").asLong();

		MvcResult categoriesResult = mockMvc.perform(get("/api/categories"))
				.andExpect(status().isOk())
				.andReturn();
		JsonNode categories = objectMapper.readTree(categoriesResult.getResponse().getContentAsString());
		long bugCategoryId = categories.get(0).get("id").asLong();
		long securityCategoryId = categories.get(categories.size() - 1).get("id").asLong();

		// Unknown requesterUserId -> 404
		mockMvc.perform(post("/api/tickets")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
								  "title": "Unknown user test",
								  "description": "Should fail when requester user does not exist.",
								  "requesterUserId": 999999,
								  "priorityId": %d,
								  "categoryId": %d
								}
								""".formatted(lowPriorityId, bugCategoryId)))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.message").value("Requester user not found"));

		// Create ticket for signed-up user Alice with LOW priority
		MvcResult createResult = mockMvc.perform(post("/api/tickets")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
								  "title": "Login page error",
								  "description": "Users cannot sign in when clicking the submit button.",
								  "requesterUserId": %d,
								  "requesterEmail": "alice@example.com",
								  "priorityId": %d,
								  "categoryId": %d
								}
								""".formatted(aliceId, lowPriorityId, bugCategoryId)))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.id").isNumber())
				.andExpect(jsonPath("$.requesterUserId").value(aliceId))
				.andExpect(jsonPath("$.requesterEmail").value("alice@example.com"))
				.andExpect(jsonPath("$.priorityId").value(lowPriorityId))
				.andExpect(jsonPath("$.priorityName").value("LOW"))
				.andExpect(jsonPath("$.statusName").value("OPEN"))
				.andReturn();

		long ticketId = objectMapper.readTree(createResult.getResponse().getContentAsString()).get("id").asLong();

		// Read all & single
		mockMvc.perform(get("/api/tickets"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[*].id", hasItem((int) ticketId)));

		mockMvc.perform(get("/api/tickets/{id}", ticketId))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.requesterUserId").value(aliceId))
				.andExpect(jsonPath("$.priorityName").value("LOW"));

		// Update ticket priority to HIGH and requester to Bob
		mockMvc.perform(put("/api/tickets/{id}", ticketId)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
								  "title": "Login page fixed check",
								  "description": "Updated description verifying priority and requester user update.",
								  "requesterUserId": %d,
								  "priorityId": %d,
								  "categoryId": %d
								}
								""".formatted(bobId, highPriorityId, securityCategoryId)))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.title").value("Login page fixed check"))
				.andExpect(jsonPath("$.requesterUserId").value(bobId))
				.andExpect(jsonPath("$.requesterEmail").value("bob@example.com"))
				.andExpect(jsonPath("$.priorityId").value(highPriorityId))
				.andExpect(jsonPath("$.priorityName").value("HIGH"))
				.andExpect(jsonPath("$.categoryId").value(securityCategoryId));

		// Delete and confirm 404
		mockMvc.perform(delete("/api/tickets/{id}", ticketId))
				.andExpect(status().isNoContent());

		mockMvc.perform(get("/api/tickets/{id}", ticketId))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.message").value("Ticket not found"));
	}

	@Test
	void savedViewsCrudPersistsAndUpdatesName() throws Exception {
		mockMvc.perform(post("/api/auth/signup")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
								  "email": "views@example.com",
								  "password": "password123"
								}
								"""))
				.andExpect(status().isCreated());

		mockMvc.perform(post("/api/filters")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
								  "userEmail": "views@example.com",
								  "name": "   ",
								  "filters": [
								    {
								      "firstFilter": {
								        "field": "title",
								        "operation": "CONTAINS",
								        "value": "bug"
								      },
								      "relation": "NULL",
								      "children": []
								    }
								  ]
								}
								"""))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.name").exists());

		MvcResult created = mockMvc.perform(post("/api/filters")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
								  "userEmail": "views@example.com",
								  "name": "High Priority Bugs",
								  "filters": [
								    {
								      "firstFilter": {
								        "field": "title",
								        "operation": "CONTAINS",
								        "value": "bug"
								      },
								      "relation": "NULL",
								      "children": []
								    }
								  ]
								}
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.id").isNumber())
				.andExpect(jsonPath("$.name").value("High Priority Bugs"))
				.andReturn();

		long viewId = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();

		mockMvc.perform(get("/api/filters"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[*].name", hasItem("High Priority Bugs")));

		mockMvc.perform(put("/api/filters/{id}", viewId)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
								  "userEmail": "views@example.com",
								  "name": "Critical Bugs",
								  "filters": [
								    {
								      "firstFilter": {
								        "field": "title",
								        "operation": "CONTAINS",
								        "value": "critical"
								      },
								      "relation": "NULL",
								      "children": []
								    }
								  ]
								}
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.name").value("Critical Bugs"));

		mockMvc.perform(delete("/api/filters/{id}", viewId))
				.andExpect(status().isOk());
	}

	@Test
	void ticketFilterSupportsPriorityCategoryDateAndErrorHandling() throws Exception {
		mockMvc.perform(post("/api/auth/signup")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
								  "email": "filtertest@example.com",
								  "password": "password123"
								}
								"""))
				.andExpect(status().isCreated());

		JsonNode priorities = objectMapper.readTree(
				mockMvc.perform(get("/api/priorities"))
						.andExpect(status().isOk())
						.andReturn()
						.getResponse()
						.getContentAsString()
		);
		long lowPriorityId = findLookupId(priorities, "LOW");
		long highPriorityId = findLookupId(priorities, "HIGH");

		JsonNode categories = objectMapper.readTree(
				mockMvc.perform(get("/api/categories"))
						.andExpect(status().isOk())
						.andReturn()
						.getResponse()
						.getContentAsString()
		);
		long bugCategoryId = findLookupId(categories, "BUG");
		long securityCategoryId = findLookupId(categories, "SECURITY");

		mockMvc.perform(post("/api/tickets")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
								  "title": "Filter High Bug",
								  "description": "High priority bug for filter integration test.",
								  "requesterEmail": "filtertest@example.com",
								  "priorityId": %d,
								  "categoryId": %d
								}
								""".formatted(highPriorityId, bugCategoryId)))
				.andExpect(status().isCreated());

		mockMvc.perform(post("/api/tickets")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
								  "title": "Filter Low Security",
								  "description": "Low priority security ticket for filter integration test.",
								  "requesterEmail": "filtertest@example.com",
								  "priorityId": %d,
								  "categoryId": %d
								}
								""".formatted(lowPriorityId, securityCategoryId)))
				.andExpect(status().isCreated());

		// Priority filtering (case-insensitive EQUAL and NOT_EQUAL)
		mockMvc.perform(post("/api/tickets/filter")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								[
								  {
								    "firstFilter": { "field": "priorityName", "operation": "EQUAL", "value": "high" },
								    "relation": "NULL",
								    "children": []
								  }
								]
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[*].title", hasItem("Filter High Bug")))
				.andExpect(jsonPath("$[?(@.title == 'Filter Low Security')]", hasSize(0)));

		mockMvc.perform(post("/api/tickets/filter")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								[
								  {
								    "firstFilter": { "field": "priorityName", "operation": "NOT_EQUAL", "value": "HIGH" },
								    "relation": "NULL",
								    "children": []
								  }
								]
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[*].title", hasItem("Filter Low Security")))
				.andExpect(jsonPath("$[?(@.title == 'Filter High Bug')]", hasSize(0)));

		// Category filtering (categoryName, legacy category alias, CONTAINS)
		mockMvc.perform(post("/api/tickets/filter")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								[
								  {
								    "firstFilter": { "field": "categoryName", "operation": "EQUAL", "value": "BUG" },
								    "relation": "NULL",
								    "children": []
								  }
								]
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[*].title", hasItem("Filter High Bug")))
				.andExpect(jsonPath("$[?(@.title == 'Filter Low Security')]", hasSize(0)));

		mockMvc.perform(post("/api/tickets/filter")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								[
								  {
								    "firstFilter": { "field": "category", "operation": "EQUAL", "value": "SECURITY" },
								    "relation": "NULL",
								    "children": []
								  }
								]
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[*].title", hasItem("Filter Low Security")))
				.andExpect(jsonPath("$[?(@.title == 'Filter High Bug')]", hasSize(0)));

		mockMvc.perform(post("/api/tickets/filter")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								[
								  {
								    "firstFilter": { "field": "categoryName", "operation": "CONTAINS", "value": "sec" },
								    "relation": "NULL",
								    "children": []
								  }
								]
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[*].title", hasItem("Filter Low Security")));

		// Date filtering (LocalDate calendar-day semantics + ISO LocalDateTime + invalid date 400)
		String today = LocalDate.now().toString();
		String yesterday = LocalDate.now().minusDays(1).toString();
		String tomorrow = LocalDate.now().plusDays(1).toString();

		mockMvc.perform(post("/api/tickets/filter")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								[
								  {
								    "firstFilter": { "field": "createdAt", "operation": "EQUAL", "value": "%s" },
								    "relation": "NULL",
								    "children": []
								  }
								]
								""".formatted(today)))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[*].title", hasItem("Filter High Bug")))
				.andExpect(jsonPath("$[*].title", hasItem("Filter Low Security")));

		mockMvc.perform(post("/api/tickets/filter")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								[
								  {
								    "firstFilter": { "field": "createdAt", "operation": "GREATER_THAN", "value": "%s" },
								    "relation": "NULL",
								    "children": []
								  }
								]
								""".formatted(yesterday)))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[*].title", hasItem("Filter High Bug")));

		mockMvc.perform(post("/api/tickets/filter")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								[
								  {
								    "firstFilter": { "field": "createdAt", "operation": "GREATER_THAN", "value": "%s" },
								    "relation": "NULL",
								    "children": []
								  }
								]
								""".formatted(today)))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(0)));

		mockMvc.perform(post("/api/tickets/filter")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								[
								  {
								    "firstFilter": { "field": "createdAt", "operation": "SMALLER_THAN", "value": "%s" },
								    "relation": "NULL",
								    "children": []
								  }
								]
								""".formatted(tomorrow)))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[*].title", hasItem("Filter High Bug")));

		mockMvc.perform(post("/api/tickets/filter")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								[
								  {
								    "firstFilter": { "field": "createdAt", "operation": "SMALLER_THAN", "value": "%s" },
								    "relation": "NULL",
								    "children": []
								  }
								]
								""".formatted(today)))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(0)));

		mockMvc.perform(post("/api/tickets/filter")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								[
								  {
								    "firstFilter": { "field": "createdAt", "operation": "GREATER_THAN", "value": "2020-01-01T00:00:00" },
								    "relation": "NULL",
								    "children": []
								  }
								]
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[*].title", hasItem("Filter High Bug")));

		mockMvc.perform(post("/api/tickets/filter")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								[
								  {
								    "firstFilter": { "field": "createdAt", "operation": "EQUAL", "value": "not-a-date" },
								    "relation": "NULL",
								    "children": []
								  }
								]
								"""))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").exists());
	}

	private long findLookupId(JsonNode items, String name) {
		for (JsonNode item : items) {
			if (name.equals(item.get("name").asText())) {
				return item.get("id").asLong();
			}
		}
		throw new AssertionError("Lookup item not found: " + name);
	}

}
