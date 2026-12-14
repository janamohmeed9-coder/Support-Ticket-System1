package com.tranning.support_ticket_system.controllers;

import com.tranning.support_ticket_system.dto.request.DependencyPair;
import com.tranning.support_ticket_system.dto.request.ReplaceDependenciesRequest;
import com.tranning.support_ticket_system.dto.response.DependencyGraphResponse;
import com.tranning.support_ticket_system.dto.response.DependencyResponce;
import com.tranning.support_ticket_system.service.DependencyService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/api/dependency")
public class DependencyController {
    @Autowired
    private DependencyService dependencyService;

    @GetMapping("/{ticketId}")
    public List<Long> getDependenciesForTicket(@PathVariable Long ticketId) throws Exception {
        return dependencyService.getDirectDependencies(ticketId);
    }

    @PutMapping("/{ticketId}")
    public ResponseEntity replace(@PathVariable Long ticketId,
                                  @Valid @RequestBody ReplaceDependenciesRequest request) throws Exception {
         dependencyService.replaceDependencies(ticketId, request.blockedTicketIds());
         return ResponseEntity.ok().build();
    }

    @GetMapping("/diagram")
    public Map<Long, Set<Long>> getDependencies() throws Exception {
        return dependencyService.getAllDependencies();
    }


    @GetMapping("/diagram/{ticket_id}")
    public DependencyGraphResponse getDependencyById(@PathVariable Long ticket_id) throws Exception {
        return dependencyService.getDependencyByTicketId(ticket_id);
    }

    @PostMapping
    public DependencyResponce addDependency(@Valid @RequestBody DependencyPair request) throws Exception {
        return dependencyService.addDependency(request);
    }

    @DeleteMapping
    public void deleteDependency(@RequestBody DependencyPair request) throws Exception {
        dependencyService.deleteDependency(request);
    }

}
