package com.tranning.support_ticket_system.service;

import com.tranning.support_ticket_system.dto.request.DependencyPair;
import com.tranning.support_ticket_system.dto.response.DependencyGraphResponse;
import com.tranning.support_ticket_system.dto.response.DependencyResponce;
import com.tranning.support_ticket_system.dto.response.TicketNodeInfo;
import com.tranning.support_ticket_system.entity.Ticket;
import com.tranning.support_ticket_system.entity.TicketDependencies;
import com.tranning.support_ticket_system.exception.ResourceNotFoundException;
import com.tranning.support_ticket_system.graph.Algorithms;
import com.tranning.support_ticket_system.graph.Graph;
import com.tranning.support_ticket_system.mapper.DependencyMapper;
import com.tranning.support_ticket_system.repository.DependenciesRepo;
import com.tranning.support_ticket_system.repository.DependencyEdgeView;
import com.tranning.support_ticket_system.repository.TicketRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class DependencyService {
    @Autowired
    private DependenciesRepo dependenciesRepo;
    @Autowired
    private TicketRepository ticketRepository;
    @Autowired
    private DependencyMapper dependencyMapper;

    private Graph getDependencyGraph() throws Exception {
        Graph graph = new Graph();
        List<Ticket> ticket_ids = ticketRepository.findAll();
        for (Ticket ticket : ticket_ids) {
            graph.addNode(ticket.getId());
        }
        List<DependencyPair> dependencyResponse = dependenciesRepo.findAllPairs();
        for (DependencyPair dependencyPair : dependencyResponse) {
            long blocked_id = dependencyPair.blockedTicketId();
            long ticket_id = dependencyPair.ticketId();
            graph.addEdge(ticket_id, blocked_id);
        }
        return graph;
    }



    @Transactional(readOnly = true)
    public Map<Long, Set<Long>> getAllDependencies() throws Exception {
        Graph graph = getDependencyGraph();
        graph.delete_redundant();
        return graph.adjList;
    }

    @Transactional(readOnly = true)
    public List<Long> getDirectDependencies(Long ticketId) {
        if (!ticketRepository.existsById(ticketId)) {
            throw new ResourceNotFoundException("Ticket " + ticketId + " not found");
        }
        return dependenciesRepo.findBlockedIdsByTicketId(ticketId);
    }

    @Transactional
    public void replaceDependencies(Long ticketId, Set<Long> newIds) throws Exception {
        if (!ticketRepository.existsById(ticketId)) {
            throw new ResourceNotFoundException("Ticket " + ticketId + " not found");
        }
        if (newIds.contains(ticketId)) {
            throw new IllegalArgumentException("A ticket can't depend on itself");
        }
        if (ticketRepository.findAllById(newIds).size() != newIds.size()) {
            throw new ResourceNotFoundException("One or more tickets not found");
        }

        Set<Long> current = new HashSet<>(dependenciesRepo.findBlockedIdsByTicketId(ticketId));

        Set<Long> toRemove = new HashSet<>(current);
        toRemove.removeAll(newIds);

        Set<Long> toAdd = new HashSet<>(newIds);
        toAdd.removeAll(current);

        Graph graph = getDependencyGraph();
        for (Long id : toRemove){
            graph.deleteEdge(ticketId, id);
            dependenciesRepo.deleteByTicketIdAndBlockedTicketId(ticketId, id);
        }
        for (Long id : toAdd){
            if(ticketRepository.existsById(id)){
                graph.safelyAddEdge(ticketId, id);
                TicketDependencies dep = new TicketDependencies();
                dep.setTicket(ticketRepository.getReferenceById(ticketId));
                dep.setBlockedTicket(ticketRepository.getReferenceById(id));
                dependenciesRepo.save(dep);
            }

        }

    }

    @Transactional(readOnly = true)
    public DependencyGraphResponse getDependencyByTicketId(Long ticket_id) throws Exception {
        if (!ticketRepository.existsById(ticket_id)) {
            throw new ResourceNotFoundException("Ticket " + ticket_id + " not found");
        }

        Graph graph = new Graph();
        graph.addNode(ticket_id);
        List<DependencyEdgeView> edges = dependenciesRepo.findReachableEdges(ticket_id);
        for (DependencyEdgeView edge : edges) {
            graph.addNode(edge.getTicketId());
            graph.addNode(edge.getBlockedTicketId());
        }
        for (DependencyEdgeView edge : edges) {
            graph.addEdge(edge.getTicketId(), edge.getBlockedTicketId());
        }
        graph.delete_redundant();

        Map<Long, Set<Long>> traversal = Algorithms.bfsTraversal(graph, ticket_id);

        Set<Long> involvedIds = new HashSet<>();
        for (Map.Entry<Long, Set<Long>> entry : traversal.entrySet()) {
            involvedIds.add(entry.getKey());
            if (entry.getValue() != null) {
                involvedIds.addAll(entry.getValue());
            }
        }

        Map<Long, TicketNodeInfo> nodesMap = new java.util.HashMap<>();
        for (Ticket t : ticketRepository.findAllById(involvedIds)) {
            String priorityName = t.getPriority() != null ? t.getPriority().getPriority() : null;
            nodesMap.put(t.getId(), new TicketNodeInfo(t.getId(), t.getTitle(), priorityName));
        }

        return new DependencyGraphResponse(traversal, nodesMap);
    }
    @Transactional
    public DependencyResponce addDependency(DependencyPair request) throws Exception {
        if (!ticketRepository.existsById(request.ticketId())) {
            throw new ResourceNotFoundException("Ticket " + request.ticketId() + " not found");
        }
        if (!ticketRepository.existsById(request.blockedTicketId())) {
            throw new ResourceNotFoundException("Ticket " + request.blockedTicketId() + " not found");
        }

        Graph graph = getDependencyGraph();
        graph.safelyAddEdge(request.ticketId(), request.blockedTicketId());


        return dependencyMapper.toResponse(dependenciesRepo.save(dependencyMapper.toEntity(request)));
    }

    @Transactional
    public void deleteDependency(DependencyPair request) throws Exception {
        dependenciesRepo.deleteByTicketIdAndBlockedTicketId(request.ticketId(), request.blockedTicketId());

    }

}
