/**
 * Learning Graph System - Visualization
 * 
 * PEDAGOGICAL INTENT:
 * Visual representation of the learning graph helps students:
 * - See the structure of knowledge
 * - Understand their current position
 * - Identify optimal next steps
 * 
 * Uses Cytoscape.js for graph rendering.
 * 
 * Color coding:
 * - Green: Mastered concepts
 * - Blue: Frontier (ready to learn)
 * - Amber/Yellow: In progress
 * - Gray: Blocked (missing prerequisites)
 */

const Visualization = (function() {
    'use strict';

    let cy = null; // Cytoscape instance
    let currentLayout = 'dagre';

    // Color scheme for concept states
    const COLORS = {
        mastered: {
            bg: '#22c55e',      // Green
            border: '#16a34a',
            text: '#ffffff'
        },
        frontier: {
            bg: '#3b82f6',      // Blue
            border: '#2563eb',
            text: '#ffffff'
        },
        'in-progress': {
            bg: '#f59e0b',      // Amber
            border: '#d97706',
            text: '#ffffff'
        },
        blocked: {
            bg: '#9ca3af',      // Gray
            border: '#6b7280',
            text: '#374151'
        }
    };

    // Layout configurations
    const LAYOUTS = {
        dagre: {
            name: 'dagre',
            rankDir: 'TB',        // Top to bottom
            nodeSep: 50,
            rankSep: 80,
            edgeSep: 10,
            animate: true,
            animationDuration: 300
        },
        breadthfirst: {
            name: 'breadthfirst',
            directed: true,
            spacingFactor: 1.5,
            animate: true,
            animationDuration: 300
        },
        circle: {
            name: 'circle',
            animate: true,
            animationDuration: 300
        },
        concentric: {
            name: 'concentric',
            concentric: function(node) {
                // Place by difficulty level
                return 6 - (node.data('difficulty') || 1);
            },
            levelWidth: function() { return 2; },
            animate: true,
            animationDuration: 300
        },
        cose: {
            name: 'cose',
            animate: true,
            animationDuration: 500,
            nodeRepulsion: 8000,
            idealEdgeLength: 100
        }
    };

    /**
     * Initialize Cytoscape visualization
     * @param {string} containerId - DOM element ID for the graph container
     * @param {Array} nodes - Concept nodes
     * @param {Array} edges - Dependency edges
     * @param {Object} derivedState - Student's derived state
     * @param {Function} onNodeClick - Callback when node is clicked
     * @returns {Object} - Cytoscape instance
     */
    function initialize(containerId, nodes, edges, derivedState, onNodeClick) {
        const container = document.getElementById(containerId);
        if (!container) {
            console.error(`Container #${containerId} not found`);
            return null;
        }

        // Transform data for Cytoscape
        const cyNodes = nodes.map(node => ({
            data: {
                id: node.id,
                label: node.label,
                description: node.description,
                difficulty: node.difficulty,
                tags: node.tags,
                state: getNodeState(node.id, derivedState)
            }
        }));

        const cyEdges = edges.map((edge, index) => ({
            data: {
                id: `edge-${index}`,
                source: edge.from,
                target: edge.to,
                type: edge.type || 'requires'
            }
        }));

        // Create Cytoscape instance
        cy = cytoscape({
            container: container,
            elements: {
                nodes: cyNodes,
                edges: cyEdges
            },
            style: getStylesheet(),
            layout: LAYOUTS[currentLayout],
            wheelSensitivity: 0.3,
            minZoom: 0.2,
            maxZoom: 3
        });

        // Event handlers
        cy.on('tap', 'node', function(evt) {
            const nodeData = evt.target.data();
            if (onNodeClick) {
                onNodeClick(nodeData);
            }
        });

        // Hover effects
        cy.on('mouseover', 'node', function(evt) {
            evt.target.addClass('hover');
            highlightPath(evt.target.id());
        });

        cy.on('mouseout', 'node', function(evt) {
            evt.target.removeClass('hover');
            clearHighlights();
        });

        return cy;
    }

    /**
     * Get the state of a node based on derived state
     */
    function getNodeState(nodeId, derivedState) {
        if (derivedState.mastered.includes(nodeId)) return 'mastered';
        if (derivedState.frontier.includes(nodeId)) return 'frontier';
        if (derivedState.inProgress.includes(nodeId)) return 'in-progress';
        return 'blocked';
    }

    /**
     * Generate Cytoscape stylesheet
     */
    function getStylesheet() {
        return [
            // Base node style
            {
                selector: 'node',
                style: {
                    'label': 'data(label)',
                    'text-valign': 'center',
                    'text-halign': 'center',
                    'font-size': '12px',
                    'font-weight': '500',
                    'width': 'label',
                    'height': 'label',
                    'padding': '12px',
                    'shape': 'round-rectangle',
                    'text-wrap': 'wrap',
                    'text-max-width': '120px',
                    'border-width': 2,
                    'transition-property': 'background-color, border-color, opacity',
                    'transition-duration': '0.2s'
                }
            },
            // State-based node colors
            {
                selector: 'node[state="mastered"]',
                style: {
                    'background-color': COLORS.mastered.bg,
                    'border-color': COLORS.mastered.border,
                    'color': COLORS.mastered.text
                }
            },
            {
                selector: 'node[state="frontier"]',
                style: {
                    'background-color': COLORS.frontier.bg,
                    'border-color': COLORS.frontier.border,
                    'color': COLORS.frontier.text
                }
            },
            {
                selector: 'node[state="in-progress"]',
                style: {
                    'background-color': COLORS['in-progress'].bg,
                    'border-color': COLORS['in-progress'].border,
                    'color': COLORS['in-progress'].text
                }
            },
            {
                selector: 'node[state="blocked"]',
                style: {
                    'background-color': COLORS.blocked.bg,
                    'border-color': COLORS.blocked.border,
                    'color': COLORS.blocked.text
                }
            },
            // Hover state
            {
                selector: 'node.hover',
                style: {
                    'border-width': 4,
                    'z-index': 999
                }
            },
            // Selected state
            {
                selector: 'node:selected',
                style: {
                    'border-width': 4,
                    'border-color': '#1e40af',
                    'box-shadow': '0 0 10px rgba(0,0,0,0.3)'
                }
            },
            // Highlighted nodes (path)
            {
                selector: 'node.highlighted',
                style: {
                    'border-width': 3,
                    'border-color': '#1e40af',
                    'opacity': 1
                }
            },
            // Dimmed nodes (not in path)
            {
                selector: 'node.dimmed',
                style: {
                    'opacity': 0.3
                }
            },
            // Base edge style
            {
                selector: 'edge',
                style: {
                    'width': 2,
                    'line-color': '#94a3b8',
                    'target-arrow-color': '#94a3b8',
                    'target-arrow-shape': 'triangle',
                    'curve-style': 'bezier',
                    'arrow-scale': 1.2,
                    'transition-property': 'line-color, target-arrow-color, opacity',
                    'transition-duration': '0.2s'
                }
            },
            // Highlighted edges
            {
                selector: 'edge.highlighted',
                style: {
                    'line-color': '#1e40af',
                    'target-arrow-color': '#1e40af',
                    'width': 3,
                    'opacity': 1,
                    'z-index': 999
                }
            },
            // Dimmed edges
            {
                selector: 'edge.dimmed',
                style: {
                    'opacity': 0.15
                }
            }
        ];
    }

    /**
     * Update node states based on new derived state
     * @param {Object} derivedState - New derived state
     */
    function updateNodeStates(derivedState) {
        if (!cy) return;

        cy.nodes().forEach(node => {
            const nodeId = node.id();
            const newState = getNodeState(nodeId, derivedState);
            node.data('state', newState);
        });
    }

    /**
     * Change graph layout
     * @param {string} layoutName - Layout name ('dagre', 'breadthfirst', 'circle', 'concentric', 'cose')
     */
    function setLayout(layoutName) {
        if (!cy) return;
        
        if (!LAYOUTS[layoutName]) {
            console.warn(`Unknown layout: ${layoutName}`);
            return;
        }

        currentLayout = layoutName;
        const layout = cy.layout(LAYOUTS[layoutName]);
        layout.run();
    }

    /**
     * Highlight the path to a specific node
     * @param {string} nodeId - Target node ID
     */
    function highlightPath(nodeId) {
        if (!cy) return;

        const node = cy.getElementById(nodeId);
        if (!node.length) return;

        // Get all predecessors (prerequisites)
        const predecessors = node.predecessors();
        
        // Dim all elements first
        cy.elements().addClass('dimmed');
        
        // Highlight the target and its predecessors
        node.removeClass('dimmed').addClass('highlighted');
        predecessors.removeClass('dimmed').addClass('highlighted');
    }

    /**
     * Clear all highlights
     */
    function clearHighlights() {
        if (!cy) return;
        cy.elements().removeClass('dimmed highlighted');
    }

    /**
     * Focus on a specific node (center and zoom)
     * @param {string} nodeId - Node ID to focus on
     */
    function focusNode(nodeId) {
        if (!cy) return;

        const node = cy.getElementById(nodeId);
        if (!node.length) return;

        cy.animate({
            fit: {
                eles: node.predecessors().add(node).add(node.successors()),
                padding: 50
            },
            duration: 300
        });
    }

    /**
     * Highlight a learning path
     * @param {Array} pathIds - Array of node IDs in the path
     */
    function highlightLearningPath(pathIds) {
        if (!cy) return;

        // Dim everything first
        cy.elements().addClass('dimmed');

        // Highlight nodes in path
        pathIds.forEach((nodeId, index) => {
            const node = cy.getElementById(nodeId);
            if (node.length) {
                node.removeClass('dimmed').addClass('highlighted');
            }
        });

        // Highlight edges between consecutive path nodes
        for (let i = 0; i < pathIds.length - 1; i++) {
            const edge = cy.edges().filter(e => 
                e.source().id() === pathIds[i] && 
                e.target().id() === pathIds[i + 1]
            );
            edge.removeClass('dimmed').addClass('highlighted');
        }
    }

    /**
     * Fit the graph to the viewport
     */
    function fit() {
        if (!cy) return;
        cy.fit(null, 30);
    }

    /**
     * Reset zoom to default
     */
    function resetZoom() {
        if (!cy) return;
        cy.zoom(1);
        cy.center();
    }

    /**
     * Get available layout names
     * @returns {Array} - Array of layout names
     */
    function getAvailableLayouts() {
        return Object.keys(LAYOUTS);
    }

    /**
     * Export graph as PNG
     * @returns {string} - Base64 PNG data URL
     */
    function exportPNG() {
        if (!cy) return null;
        return cy.png({
            output: 'base64uri',
            bg: '#ffffff',
            scale: 2
        });
    }

    /**
     * Destroy the visualization (cleanup)
     */
    function destroy() {
        if (cy) {
            cy.destroy();
            cy = null;
        }
    }

    /**
     * Get cytoscape instance
     * @returns {Object} - Cytoscape instance
     */
    function getInstance() {
        return cy;
    }

    // Public API
    return {
        initialize,
        updateNodeStates,
        setLayout,
        highlightPath,
        clearHighlights,
        focusNode,
        highlightLearningPath,
        fit,
        resetZoom,
        getAvailableLayouts,
        exportPNG,
        destroy,
        getInstance,
        COLORS
    };
})();

// Export for Node.js environments (testing)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Visualization;
}
