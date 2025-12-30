/**
 * Learning Graph System - Graph Algorithms
 * 
 * PEDAGOGICAL INTENT:
 * These algorithms implement deterministic graph traversal for learning path computation.
 * NO AI/ML is used here - all logic is transparent and predictable.
 * 
 * All algorithms run in O(V + E) time complexity where:
 * - V = number of concept nodes
 * - E = number of dependency edges
 * 
 * LLM CONSTRAINT NOTICE:
 * LLMs are used ONLY during authoring to generate the graph structure.
 * These runtime algorithms are purely deterministic - no inference, no ranking.
 */

const GraphAlgorithms = (function() {
    'use strict';

    /**
     * Build adjacency list representation from edges
     * @param {Array} nodes - Array of concept nodes
     * @param {Array} edges - Array of dependency edges
     * @returns {Object} - Adjacency list and reverse adjacency list
     * 
     * Time Complexity: O(V + E)
     */
    function buildAdjacencyLists(nodes, edges) {
        const adjacency = {};      // concept -> concepts that depend on it (outgoing)
        const reverseAdj = {};     // concept -> concepts it depends on (incoming/prerequisites)
        
        // Initialize empty arrays for all nodes
        nodes.forEach(node => {
            adjacency[node.id] = [];
            reverseAdj[node.id] = [];
        });
        
        // Populate from edges
        // Edge semantics: { from: "prereq", to: "dependent", type: "requires" }
        // Meaning: "dependent" requires "prereq"
        edges.forEach(edge => {
            if (adjacency[edge.from] !== undefined) {
                adjacency[edge.from].push(edge.to);
            }
            if (reverseAdj[edge.to] !== undefined) {
                reverseAdj[edge.to].push(edge.from);
            }
        });
        
        return { adjacency, reverseAdj };
    }

    /**
     * Topological Sort using Kahn's Algorithm
     * Produces a valid learning sequence respecting all prerequisites.
     * 
     * @param {Array} nodes - Array of concept nodes
     * @param {Array} edges - Array of dependency edges
     * @param {string} strategy - Sorting strategy: 'default', 'difficulty-asc', 'difficulty-desc'
     * @returns {Object} - { sorted: Array of node ids, hasCycle: boolean }
     * 
     * PEDAGOGICAL INTENT:
     * The topological sort ensures students never encounter a concept
     * before its prerequisites. This is the foundation of structured learning.
     * 
     * Time Complexity: O(V + E)
     */
    function topologicalSort(nodes, edges, strategy = 'default') {
        const { adjacency, reverseAdj } = buildAdjacencyLists(nodes, edges);
        const nodeMap = new Map(nodes.map(n => [n.id, n]));
        
        // Calculate in-degree for each node
        const inDegree = {};
        nodes.forEach(node => {
            inDegree[node.id] = reverseAdj[node.id].length;
        });
        
        // Initialize queue with nodes that have no prerequisites
        let queue = nodes
            .filter(node => inDegree[node.id] === 0)
            .map(node => node.id);
        
        // Apply sorting strategy to initial queue
        queue = applySortStrategy(queue, nodeMap, strategy);
        
        const sorted = [];
        let processed = 0;
        
        while (queue.length > 0) {
            // Take the first node (already sorted by strategy)
            const current = queue.shift();
            sorted.push(current);
            processed++;
            
            // Collect newly available nodes
            const newlyAvailable = [];
            adjacency[current].forEach(neighbor => {
                inDegree[neighbor]--;
                if (inDegree[neighbor] === 0) {
                    newlyAvailable.push(neighbor);
                }
            });
            
            // Sort new nodes by strategy and add to queue
            const sortedNew = applySortStrategy(newlyAvailable, nodeMap, strategy);
            queue.push(...sortedNew);
            
            // Re-sort entire queue to maintain strategy order
            queue = applySortStrategy(queue, nodeMap, strategy);
        }
        
        // If we didn't process all nodes, there's a cycle
        const hasCycle = processed !== nodes.length;
        
        return { sorted, hasCycle };
    }

    /**
     * Apply sorting strategy to a list of node IDs
     */
    function applySortStrategy(nodeIds, nodeMap, strategy) {
        if (strategy === 'default') {
            return [...nodeIds].sort(); // Alphabetical for determinism
        }
        
        return [...nodeIds].sort((a, b) => {
            const nodeA = nodeMap.get(a);
            const nodeB = nodeMap.get(b);
            
            if (strategy === 'difficulty-asc') {
                return (nodeA.difficulty || 0) - (nodeB.difficulty || 0);
            } else if (strategy === 'difficulty-desc') {
                return (nodeB.difficulty || 0) - (nodeA.difficulty || 0);
            }
            return a.localeCompare(b); // Fallback to alphabetical
        });
    }

    /**
     * Get direct prerequisites for a concept
     * 
     * @param {string} conceptId - The concept to find prerequisites for
     * @param {Array} nodes - Array of concept nodes
     * @param {Array} edges - Array of dependency edges
     * @returns {Array} - Array of prerequisite concept IDs
     * 
     * PEDAGOGICAL INTENT:
     * Direct prerequisites are the immediate concepts a student must
     * understand before tackling the target concept.
     * 
     * Time Complexity: O(V + E) for building, O(1) for lookup after
     */
    function getDirectPrerequisites(conceptId, nodes, edges) {
        const { reverseAdj } = buildAdjacencyLists(nodes, edges);
        return reverseAdj[conceptId] || [];
    }

    /**
     * Get all ancestors (transitive prerequisites) for a concept
     * Uses BFS to find all nodes that must be learned before this concept.
     * 
     * @param {string} conceptId - The concept to find all prerequisites for
     * @param {Array} nodes - Array of concept nodes
     * @param {Array} edges - Array of dependency edges
     * @returns {Array} - Array of all ancestor concept IDs (transitive closure)
     * 
     * PEDAGOGICAL INTENT:
     * The ancestor closure shows the complete learning path required
     * to reach a concept. This helps students understand the full
     * commitment required to learn something.
     * 
     * Time Complexity: O(V + E)
     */
    function getAncestorClosure(conceptId, nodes, edges) {
        const { reverseAdj } = buildAdjacencyLists(nodes, edges);
        const ancestors = new Set();
        const queue = [...(reverseAdj[conceptId] || [])];
        
        while (queue.length > 0) {
            const current = queue.shift();
            if (!ancestors.has(current)) {
                ancestors.add(current);
                const prereqs = reverseAdj[current] || [];
                queue.push(...prereqs);
            }
        }
        
        return Array.from(ancestors);
    }

    /**
     * Get all descendants (concepts that depend on this one)
     * 
     * @param {string} conceptId - The concept to find dependents for
     * @param {Array} nodes - Array of concept nodes
     * @param {Array} edges - Array of dependency edges
     * @returns {Array} - Array of dependent concept IDs
     * 
     * PEDAGOGICAL INTENT:
     * Shows what becomes learnable after mastering a concept.
     * Motivates students by showing the value of current learning.
     * 
     * Time Complexity: O(V + E)
     */
    function getDescendants(conceptId, nodes, edges) {
        const { adjacency } = buildAdjacencyLists(nodes, edges);
        const descendants = new Set();
        const queue = [...(adjacency[conceptId] || [])];
        
        while (queue.length > 0) {
            const current = queue.shift();
            if (!descendants.has(current)) {
                descendants.add(current);
                const dependents = adjacency[current] || [];
                queue.push(...dependents);
            }
        }
        
        return Array.from(descendants);
    }

    /**
     * Detect cycles in the graph using DFS
     * 
     * @param {Array} nodes - Array of concept nodes
     * @param {Array} edges - Array of dependency edges
     * @returns {Object} - { hasCycle: boolean, cycleNodes: Array }
     * 
     * PEDAGOGICAL INTENT:
     * Cycles represent invalid prerequisite structures (circular dependencies).
     * We detect but do NOT auto-fix - the author must resolve ambiguity.
     * 
     * Time Complexity: O(V + E)
     */
    function detectCycles(nodes, edges) {
        const { adjacency } = buildAdjacencyLists(nodes, edges);
        
        const WHITE = 0; // Unvisited
        const GRAY = 1;  // Currently in recursion stack
        const BLACK = 2; // Completely processed
        
        const color = {};
        nodes.forEach(node => {
            color[node.id] = WHITE;
        });
        
        const cycleNodes = new Set();
        let hasCycle = false;
        
        function dfs(nodeId, path) {
            color[nodeId] = GRAY;
            path.push(nodeId);
            
            for (const neighbor of adjacency[nodeId] || []) {
                if (color[neighbor] === GRAY) {
                    // Found a cycle - collect all nodes in the cycle
                    hasCycle = true;
                    const cycleStart = path.indexOf(neighbor);
                    for (let i = cycleStart; i < path.length; i++) {
                        cycleNodes.add(path[i]);
                    }
                    cycleNodes.add(neighbor);
                } else if (color[neighbor] === WHITE) {
                    dfs(neighbor, path);
                }
            }
            
            path.pop();
            color[nodeId] = BLACK;
        }
        
        // Run DFS from each unvisited node
        nodes.forEach(node => {
            if (color[node.id] === WHITE) {
                dfs(node.id, []);
            }
        });
        
        return { hasCycle, cycleNodes: Array.from(cycleNodes) };
    }

    /**
     * Compute unlocked concepts based on mastery
     * A concept is unlocked if ALL its direct prerequisites meet the threshold.
     * 
     * @param {Array} nodes - Array of concept nodes
     * @param {Array} edges - Array of dependency edges
     * @param {Object} mastery - Object mapping concept id -> mastery value [0,1]
     * @param {number} threshold - Mastery threshold for "learned" (default 0.8)
     * @returns {Array} - Array of unlocked concept IDs
     * 
     * PEDAGOGICAL INTENT:
     * Unlocked concepts are those the student CAN attempt.
     * This prevents frustration from attempting concepts without prerequisites.
     * 
     * Time Complexity: O(V + E)
     */
    function getUnlockedConcepts(nodes, edges, mastery, threshold = 0.8) {
        const { reverseAdj } = buildAdjacencyLists(nodes, edges);
        const unlocked = [];
        
        nodes.forEach(node => {
            const prereqs = reverseAdj[node.id] || [];
            const allPrereqsMet = prereqs.every(prereq => 
                (mastery[prereq] || 0) >= threshold
            );
            
            if (allPrereqsMet) {
                unlocked.push(node.id);
            }
        });
        
        return unlocked;
    }

    /**
     * Compute frontier concepts (ready to learn next)
     * Frontier = unlocked AND not yet mastered
     * 
     * @param {Array} nodes - Array of concept nodes
     * @param {Array} edges - Array of dependency edges
     * @param {Object} mastery - Object mapping concept id -> mastery value [0,1]
     * @param {number} threshold - Mastery threshold (default 0.8)
     * @returns {Array} - Array of frontier concept IDs
     * 
     * PEDAGOGICAL INTENT:
     * The frontier represents optimal next learning targets.
     * Students should focus here for efficient progress.
     * 
     * Time Complexity: O(V + E)
     */
    function getFrontierConcepts(nodes, edges, mastery, threshold = 0.8) {
        const unlocked = getUnlockedConcepts(nodes, edges, mastery, threshold);
        
        return unlocked.filter(conceptId => 
            (mastery[conceptId] || 0) < threshold
        );
    }

    /**
     * Compute blocked concepts (missing prerequisites)
     * 
     * @param {Array} nodes - Array of concept nodes
     * @param {Array} edges - Array of dependency edges
     * @param {Object} mastery - Object mapping concept id -> mastery value [0,1]
     * @param {number} threshold - Mastery threshold (default 0.8)
     * @returns {Array} - Array of { conceptId, missingPrereqs } objects
     * 
     * PEDAGOGICAL INTENT:
     * Shows students what's blocking progress toward specific goals.
     * Helps with planning and setting realistic expectations.
     * 
     * Time Complexity: O(V + E)
     */
    function getBlockedConcepts(nodes, edges, mastery, threshold = 0.8) {
        const { reverseAdj } = buildAdjacencyLists(nodes, edges);
        const blocked = [];
        
        nodes.forEach(node => {
            const prereqs = reverseAdj[node.id] || [];
            const missingPrereqs = prereqs.filter(prereq => 
                (mastery[prereq] || 0) < threshold
            );
            
            if (missingPrereqs.length > 0) {
                blocked.push({
                    conceptId: node.id,
                    missingPrereqs
                });
            }
        });
        
        return blocked;
    }

    /**
     * Progress masking - compute the subgraph of unsatisfied concepts
     * Removes mastered concepts to show only remaining work.
     * 
     * @param {Array} nodes - Array of concept nodes
     * @param {Array} edges - Array of dependency edges
     * @param {Object} mastery - Object mapping concept id -> mastery value [0,1]
     * @param {number} threshold - Mastery threshold (default 0.8)
     * @returns {Object} - { nodes: Array, edges: Array } of remaining graph
     * 
     * Time Complexity: O(V + E)
     */
    function getProgressMaskedGraph(nodes, edges, mastery, threshold = 0.8) {
        const masteredIds = new Set(
            nodes
                .filter(node => (mastery[node.id] || 0) >= threshold)
                .map(node => node.id)
        );
        
        const remainingNodes = nodes.filter(node => !masteredIds.has(node.id));
        const remainingEdges = edges.filter(edge => 
            !masteredIds.has(edge.from) && !masteredIds.has(edge.to)
        );
        
        return { nodes: remainingNodes, edges: remainingEdges };
    }

    /**
     * Compute learning path from current state to target concept
     * Returns ordered sequence of concepts to learn.
     * 
     * @param {string} targetId - The goal concept
     * @param {Array} nodes - Array of concept nodes
     * @param {Array} edges - Array of dependency edges
     * @param {Object} mastery - Object mapping concept id -> mastery value [0,1]
     * @param {number} threshold - Mastery threshold (default 0.8)
     * @param {string} strategy - Sorting strategy for topological order
     * @returns {Array} - Ordered array of concept IDs to learn
     * 
     * PEDAGOGICAL INTENT:
     * This is the core "what do I need to learn?" query.
     * Answer is DETERMINISTIC based on graph structure only.
     * NO AI ranking or personalization - pure prerequisites.
     * 
     * Time Complexity: O(V + E)
     */
    function computeLearningPath(targetId, nodes, edges, mastery, threshold = 0.8, strategy = 'default') {
        // Get all prerequisites needed for target
        const allPrereqs = getAncestorClosure(targetId, nodes, edges);
        allPrereqs.push(targetId);
        
        // Filter to only unmastered concepts
        const toLearn = allPrereqs.filter(id => (mastery[id] || 0) < threshold);
        
        if (toLearn.length === 0) {
            return []; // Already mastered the target and all prereqs
        }
        
        // Create subgraph of concepts to learn
        const subNodes = nodes.filter(n => toLearn.includes(n.id));
        const subEdges = edges.filter(e => 
            toLearn.includes(e.from) && toLearn.includes(e.to)
        );
        
        // Topological sort of subgraph gives learning order
        const { sorted } = topologicalSort(subNodes, subEdges, strategy);
        
        return sorted;
    }

    // Public API
    return {
        buildAdjacencyLists,
        topologicalSort,
        getDirectPrerequisites,
        getAncestorClosure,
        getDescendants,
        detectCycles,
        getUnlockedConcepts,
        getFrontierConcepts,
        getBlockedConcepts,
        getProgressMaskedGraph,
        computeLearningPath
    };
})();

// Export for Node.js environments (testing)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = GraphAlgorithms;
}
