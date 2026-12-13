package com.tranning.support_ticket_system.dto.request;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

import java.util.List;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class FilterRequestTest {

    private static ObjectMapper objectMapper;
    private static Validator validator;

    @BeforeAll
    static void setUp() {
        objectMapper = new ObjectMapper();
        ValidatorFactory factory = Validation.buildDefaultValidatorFactory();
        validator = factory.getValidator();
    }

    @Test
    void deserializesNestedGridFilterModelArrayAndValueTypes() {
        String json = """
                [
                  {
                    "id": "550e8400-e29b-41d4-a716-446655440000",
                    "firstFilter": {
                      "field": "title",
                      "operation": "CONTAINS",
                      "value": "login"
                    },
                    "relation": "AND",
                    "children": [
                      {
                        "id": "550e8400-e29b-41d4-a716-446655440001",
                        "firstFilter": {
                          "field": "priorityId",
                          "operation": "IN",
                          "value": [1, 2, 3]
                        },
                        "relation": "OR",
                        "children": [
                          {
                            "id": "550e8400-e29b-41d4-a716-446655440002",
                            "firstFilter": {
                              "field": "requesterUserId",
                              "operation": "EQUAL",
                              "value": 42
                            },
                            "relation": "NULL",
                            "children": []
                          },
                          {
                            "id": "550e8400-e29b-41d4-a716-446655440003",
                            "firstFilter": {
                              "field": "active",
                              "operation": "NOT_EQUAL",
                              "value": true
                            },
                            "relation": "NULL",
                            "children": []
                          }
                        ]
                      },
                      {
                        "id": "550e8400-e29b-41d4-a716-446655440004",
                        "firstFilter": {
                          "field": "description",
                          "operation": "IS_NOT_NULL",
                          "value": null
                        },
                        "relation": "NULL",
                        "children": []
                      }
                    ]
                  },
                  {
                    "firstFilter": {
                      "field": "statusName",
                      "operation": "IS_NULL"
                    }
                  }
                ]
                """;

        List<FilterRequest> filters = objectMapper.readValue(json, new TypeReference<>() {});

        assertEquals(2, filters.size());

        FilterRequest root = filters.get(0);
        assertEquals("550e8400-e29b-41d4-a716-446655440000", root.getId());
        assertEquals(FilterRelation.AND, root.getRelation());
        assertEquals("title", root.getFirstFilter().getField());
        assertEquals(FilterOperation.CONTAINS, root.getFirstFilter().getOperation());
        assertEquals("login", root.getFirstFilter().getValue());
        assertEquals(2, root.getChildren().size());

        FilterRequest firstChild = root.getChildren().get(0);
        assertEquals(FilterRelation.OR, firstChild.getRelation());
        assertEquals(FilterOperation.IN, firstChild.getFirstFilter().getOperation());
        assertInstanceOf(List.class, firstChild.getFirstFilter().getValue());
        assertEquals(List.of(1, 2, 3), firstChild.getFirstFilter().getValue());
        assertEquals(2, firstChild.getChildren().size());

        FilterRequest grandChildNumber = firstChild.getChildren().get(0);
        assertEquals(FilterRelation.NULL, grandChildNumber.getRelation());
        assertEquals(42, grandChildNumber.getFirstFilter().getValue());

        FilterRequest grandChildBoolean = firstChild.getChildren().get(1);
        assertEquals(true, grandChildBoolean.getFirstFilter().getValue());

        FilterRequest secondChild = root.getChildren().get(1);
        assertEquals(FilterOperation.IS_NOT_NULL, secondChild.getFirstFilter().getOperation());
        assertNull(secondChild.getFirstFilter().getValue());

        FilterRequest omittedDefaults = filters.get(1);
        assertNull(omittedDefaults.getId());
        assertEquals(FilterRelation.NULL, omittedDefaults.getRelation());
        assertNotNull(omittedDefaults.getChildren());
        assertTrue(omittedDefaults.getChildren().isEmpty());
        assertEquals(FilterOperation.IS_NULL, omittedDefaults.getFirstFilter().getOperation());
        assertNull(omittedDefaults.getFirstFilter().getValue());
    }

    @Test
    void validatesValidAndInvalidFilterRequests() {
        FilterRequest valid = FilterRequest.builder()
                .id("550e8400-e29b-41d4-a716-446655440000")
                .firstFilter(FilterItemRequest.builder()
                        .field("title")
                        .operation(FilterOperation.EQUAL)
                        .value("Bug")
                        .build())
                .relation(FilterRelation.AND)
                .children(List.of(
                        FilterRequest.builder()
                                .firstFilter(FilterItemRequest.builder()
                                        .field("createdAt")
                                        .operation(FilterOperation.GREATER_THAN)
                                        .value("2026-01-01T00:00:00")
                                        .build())
                                .build()
                ))
                .build();

        Set<ConstraintViolation<FilterRequest>> validViolations = validator.validate(valid);
        assertTrue(validViolations.isEmpty());

        FilterRequest missingFirstFilter = FilterRequest.builder()
                .firstFilter(null)
                .build();
        Set<ConstraintViolation<FilterRequest>> missingFirstFilterViolations = validator.validate(missingFirstFilter);
        assertTrue(missingFirstFilterViolations.stream()
                .anyMatch(v -> v.getPropertyPath().toString().equals("firstFilter")));

        FilterRequest blankFieldAndNullOp = FilterRequest.builder()
                .firstFilter(FilterItemRequest.builder()
                        .field("   ")
                        .operation(null)
                        .build())
                .build();
        Set<ConstraintViolation<FilterRequest>> itemViolations = validator.validate(blankFieldAndNullOp);
        assertTrue(itemViolations.stream()
                .anyMatch(v -> v.getPropertyPath().toString().equals("firstFilter.field")));
        assertTrue(itemViolations.stream()
                .anyMatch(v -> v.getPropertyPath().toString().equals("firstFilter.operation")));

        FilterRequest invalidChild = FilterRequest.builder()
                .firstFilter(FilterItemRequest.builder()
                        .field("title")
                        .operation(FilterOperation.EQUAL)
                        .value("Bug")
                        .build())
                .relation(FilterRelation.OR)
                .children(List.of(
                        FilterRequest.builder()
                                .firstFilter(FilterItemRequest.builder()
                                        .field("")
                                        .operation(FilterOperation.SMALLER_THAN)
                                        .value(10)
                                        .build())
                                .build()
                ))
                .build();
        Set<ConstraintViolation<FilterRequest>> childViolations = validator.validate(invalidChild);
        assertTrue(childViolations.stream()
                .anyMatch(v -> v.getPropertyPath().toString().equals("children[0].firstFilter.field")));
    }
}
