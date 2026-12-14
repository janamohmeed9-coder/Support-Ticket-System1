package com.tranning.support_ticket_system.mapper;

import com.tranning.support_ticket_system.dto.request.DependencyPair;
import com.tranning.support_ticket_system.dto.response.DependencyResponce;
import com.tranning.support_ticket_system.entity.TicketDependencies;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.util.List;

@Mapper(componentModel = "spring")
public interface DependencyMapper {

    @Mapping(source = "id", target = "id")
    @Mapping(source = "ticket.id", target = "ticketId")
    @Mapping(source = "blockedTicket.id", target = "blockedTicketId")
    DependencyResponce toResponse(TicketDependencies entity);

    List<DependencyResponce> toResponseList(List<TicketDependencies> entities);

    @Mapping(target = "id", ignore = true)
    @Mapping(source = "ticketId", target = "ticket.id")
    @Mapping(source = "blockedTicketId", target = "blockedTicket.id")
    TicketDependencies toEntity(DependencyPair request);
}