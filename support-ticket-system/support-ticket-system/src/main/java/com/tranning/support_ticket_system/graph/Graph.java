package com.tranning.support_ticket_system.graph;

import com.tranning.support_ticket_system.exception.GraphException;
import lombok.NoArgsConstructor;

import java.util.*;

@NoArgsConstructor
public class Graph {
    public Map<Long, Set<Long>> adjList = new LinkedHashMap<>();


    public void addNode(long i) {
        adjList.putIfAbsent(i, new LinkedHashSet<>());
    }

    Set<Long> getConnectedNode(long u) {
        return adjList.getOrDefault(u, new LinkedHashSet<>());
    }

     public void addEdge(long u, long v) throws GraphException {
        validate(u, v);

        adjList.get(u).add(v);
    }

    public void safelyAddEdge(long u, long v) throws GraphException {
        if (u == v) {
            throw new GraphException("You can't make a connection with the same node");
        }
        validate(u, v);

        if (adjList.get(u).contains(v)) {
            throw new GraphException("this relation is already exists");
        }

        if (willMakeACyclic(u, v)) {
            throw new GraphException("That will make a cyclic connection");
        }

        adjList.get(u).add(v);

    }

    public void deleteNode(long n) {
        adjList.remove(n);
        for (Set<Long> neighbors : adjList.values()) {
            if (!neighbors.isEmpty()) {
                neighbors.remove(n);
            }
        }

    }

    public void deleteEdge(long u, long v) throws GraphException {
        validate(u, v);

        Set<Long> neighbors = adjList.get(u);
        if (!neighbors.isEmpty()) {
            neighbors.remove(v);
        }

    }

    public List<Long> findRoots() {
        Map<Long, Integer> inDegrees = new LinkedHashMap<>();
        for (long i : adjList.keySet()) {
            inDegrees.put(i, 0);
        }
        for (Map.Entry<Long, Set<Long>> node : adjList.entrySet()) {
            Set<Long> neighbors = node.getValue();
            if (neighbors != null) {
                for (long i : neighbors) {
                    inDegrees.put(i, inDegrees.getOrDefault(i, 0) + 1);
                }
            }

        }

        List<Long> rootNodes = new ArrayList<>();
        for (Map.Entry<Long, Integer> node : inDegrees.entrySet()) {
            if (node.getValue() == 0) {
                rootNodes.add(node.getKey());
            }
        }
        return rootNodes;

    }

    public List<long[]> detect_redundant() throws GraphException {
        List<long[]> redundant_path = new LinkedList<>();
        for (Map.Entry<Long, Set<Long>> entry : adjList.entrySet()) {
            long u = entry.getKey();
            Set<Long> directNeighbors = entry.getValue();
            if (directNeighbors == null || directNeighbors.isEmpty())
                continue;
            for (long v : directNeighbors) {
                if (hasAlternativePath(u, v)) {
                    long[] path = {u, v};
                    redundant_path.add(path);
                }
            }
        }


        return redundant_path;
    }

    public void delete_redundant() throws GraphException {
        for (long[] edge : detect_redundant())
            deleteEdge(edge[0], edge[1]);
    }

    private boolean hasAlternativePath(long u, long v) throws GraphException {
        Set<Long> path = new LinkedHashSet<>(adjList.get(u));
        path.remove(v);
        for (long next : path) {
            if (adjList.containsKey(next)) {
                Set<Long> visited = Algorithms.dfsTraversal(this, next, new LinkedHashSet<>());
                if (visited.contains(v)) {
                    return true;
                }
            }
        }

        return false;
    }

    public boolean willMakeACyclic(long u, long v) throws GraphException {
        validate(u, v);

        if (u == v) {
            return true;
        }

        Set<Long> visited = Algorithms.dfsTraversal(this, v, new LinkedHashSet<>());
        return visited.contains(u);
    }

    public void validate(long u, long v) throws GraphException {
        if ((!adjList.containsKey(u) || !adjList.containsKey(v)))
            throw new GraphException("this node is doesn't exist");
    }

}