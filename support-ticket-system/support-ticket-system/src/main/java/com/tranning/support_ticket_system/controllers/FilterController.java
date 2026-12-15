package com.tranning.support_ticket_system.controllers;

import com.tranning.support_ticket_system.dto.request.FilterRequest;
import com.tranning.support_ticket_system.dto.request.FilterViewRequest;
import com.tranning.support_ticket_system.entity.SavedView;
import com.tranning.support_ticket_system.service.TicketService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/filters")
public class FilterController {
    private final TicketService ticketService;

    @GetMapping
    public List<SavedView> getSavedViews(){
        return ticketService.getSavedViews();
    }

    @PutMapping("/{id}")
    public SavedView editSavedView(@PathVariable Long id, @RequestBody @Valid FilterViewRequest req){
        return this.ticketService.editView(req, id);
    }

    @DeleteMapping("/{id}")
    public void deleteView(@PathVariable Long id){
        ticketService.deleteView(id);
    }

    @PostMapping
    public SavedView createView(@RequestBody @Valid FilterViewRequest req){
        return ticketService.createView(req);
    }
}
