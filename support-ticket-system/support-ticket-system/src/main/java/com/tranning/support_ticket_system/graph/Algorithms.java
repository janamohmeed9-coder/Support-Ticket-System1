package com.tranning.support_ticket_system.graph;

import com.tranning.support_ticket_system.exception.GraphException;

import java.util.*;

public class Algorithms {
    public static Map<Long ,Set<Long>> bfsTraversal(Graph g, long source) {
        Queue<Long> q = new ArrayDeque<>();
        Set<Long> visited = new LinkedHashSet<>();
        Map<Long ,Set<Long>> levels = new LinkedHashMap<>();

        q.offer(source);
        visited.add(source);

        while (!q.isEmpty()) {
            Long currentElement = q.poll();
            levels.put(currentElement,new LinkedHashSet<>());
            Set<Long> neighboringNodes = g.getConnectedNode(currentElement);
            for (long node : neighboringNodes) {
                if (!visited.contains(node)) {
                    q.offer(node);
                    visited.add(node);
                    levels.get(currentElement).add(node);
                }

            }
        }
        return levels;

    }

    public static Set<Long> dfsTraversal(Graph g , long source , Set<Long> visited) throws GraphException {
        if(!g.adjList.containsKey(source))
            throw new GraphException("node: "+source+" doesn't exist");
        visited.add(source);
        Set<Long> connectedNodes = g.getConnectedNode(source);
        if (!connectedNodes.isEmpty()){
            for (long node :  connectedNodes){
                if (!visited.contains(node))
                    dfsTraversal(g,node,visited);
            }
        }
        return visited;

    }

}
