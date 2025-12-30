/**
 * Learning Graph System - Main Application
 * 
 * PEDAGOGICAL INTENT:
 * This is the main orchestration module that ties together:
 * - Graph data loading
 * - Student model management
 * - Visualization rendering
 * - User interactions
 * 
 * The system guides students through a learning graph using
 * DETERMINISTIC graph traversal, not AI recommendations.
 * 
 * LLM CONSTRAINT NOTICE:
 * This runtime code contains NO AI inference.
 * All learning path logic is pure graph algorithms.
 */

const LearningGraphApp = (function() {
    'use strict';

    // Application state
    let state = {
        graph: { nodes: [], edges: [] },
        student: null,
        derivedState: null,
        selectedConcept: null,
        isInitialized: false
    };

    // DOM element references
    const DOM = {};

    /**
     * Initialize the application
     */
    async function init() {
        console.log('Learning Graph System initializing...');
        
        // Cache DOM elements
        cacheDOMElements();
        
        // Set up event listeners
        setupEventListeners();
        
        // Load graph data
        await loadGraphData();
        
        // Load student data
        loadStudentData();
        
        // Validate graph
        validateGraph();
        
        // Compute derived state
        updateDerivedState();
        
        // Initialize visualization
        initializeVisualization();
        
        // Update UI
        updateUI();
        
        state.isInitialized = true;
        console.log('Learning Graph System initialized successfully');
    }

    /**
     * Cache DOM element references
     */
    function cacheDOMElements() {
        DOM.graphContainer = document.getElementById('graph-container');
        DOM.graphSelect = document.getElementById('graph-select');
        DOM.conceptPanel = document.getElementById('concept-panel');
        DOM.conceptTitle = document.getElementById('concept-title');
        DOM.conceptDescription = document.getElementById('concept-description');
        DOM.conceptDifficulty = document.getElementById('concept-difficulty');
        DOM.conceptTags = document.getElementById('concept-tags');
        DOM.conceptState = document.getElementById('concept-state');
        DOM.conceptPrereqs = document.getElementById('concept-prereqs');
        DOM.conceptUnlocks = document.getElementById('concept-unlocks');
        DOM.masterySlider = document.getElementById('mastery-slider');
        DOM.masteryValue = document.getElementById('mastery-value');
        DOM.toggleMasteryBtn = document.getElementById('toggle-mastery-btn');
        DOM.learningPathBtn = document.getElementById('learning-path-btn');
        DOM.layoutSelect = document.getElementById('layout-select');
        DOM.thresholdSlider = document.getElementById('threshold-slider');
        DOM.thresholdValue = document.getElementById('threshold-value');
        DOM.sortSelect = document.getElementById('sort-select');
        DOM.statsPanel = document.getElementById('stats-panel');
        DOM.totalConcepts = document.getElementById('total-concepts');
        DOM.masteredConcepts = document.getElementById('mastered-concepts');
        DOM.frontierConcepts = document.getElementById('frontier-concepts');
        DOM.progressBar = document.getElementById('progress-bar');
        DOM.progressPercent = document.getElementById('progress-percent');
        DOM.frontierList = document.getElementById('frontier-list');
        DOM.learningPathPanel = document.getElementById('learning-path-panel');
        DOM.learningPathList = document.getElementById('learning-path-list');
        DOM.closeLearningPath = document.getElementById('close-learning-path');
        DOM.resetBtn = document.getElementById('reset-btn');
        DOM.exportBtn = document.getElementById('export-btn');
        DOM.fitBtn = document.getElementById('fit-btn');
        DOM.cycleWarning = document.getElementById('cycle-warning');
    }

    /**
     * Set up event listeners
     */
    function setupEventListeners() {
        // Graph selection (domain switching)
        if (DOM.graphSelect) {
            DOM.graphSelect.addEventListener('change', async (e) => {
                const graphPath = e.target.value;
                await switchGraph(graphPath);
            });
        }

        // Layout selection
        if (DOM.layoutSelect) {
            DOM.layoutSelect.addEventListener('change', (e) => {
                Visualization.setLayout(e.target.value);
            });
        }

        // Threshold slider
        if (DOM.thresholdSlider) {
            DOM.thresholdSlider.addEventListener('input', (e) => {
                const threshold = parseFloat(e.target.value);
                DOM.thresholdValue.textContent = threshold.toFixed(1);
                StudentModel.setMasteryThreshold(state.student, threshold);
                updateDerivedState();
                updateUI();
                Visualization.updateNodeStates(state.derivedState);
            });
        }

        // Sort strategy
        if (DOM.sortSelect) {
            DOM.sortSelect.addEventListener('change', (e) => {
                StudentModel.setSortStrategy(state.student, e.target.value);
            });
        }

        // Mastery slider
        if (DOM.masterySlider) {
            DOM.masterySlider.addEventListener('input', (e) => {
                if (!state.selectedConcept) return;
                const mastery = parseFloat(e.target.value);
                DOM.masteryValue.textContent = mastery.toFixed(1);
            });
            
            DOM.masterySlider.addEventListener('change', (e) => {
                if (!state.selectedConcept) return;
                const mastery = parseFloat(e.target.value);
                StudentModel.setMastery(state.student, state.selectedConcept.id, mastery);
                updateDerivedState();
                updateUI();
                Visualization.updateNodeStates(state.derivedState);
            });
        }

        // Toggle mastery button
        if (DOM.toggleMasteryBtn) {
            DOM.toggleMasteryBtn.addEventListener('click', () => {
                if (!state.selectedConcept) return;
                StudentModel.toggleMastery(state.student, state.selectedConcept.id);
                updateDerivedState();
                updateUI();
                Visualization.updateNodeStates(state.derivedState);
                updateConceptPanel(state.selectedConcept);
            });
        }

        // Learning path button
        if (DOM.learningPathBtn) {
            DOM.learningPathBtn.addEventListener('click', () => {
                if (!state.selectedConcept) return;
                showLearningPath(state.selectedConcept.id);
            });
        }

        // Close learning path panel
        if (DOM.closeLearningPath) {
            DOM.closeLearningPath.addEventListener('click', () => {
                DOM.learningPathPanel.classList.add('hidden');
                Visualization.clearHighlights();
            });
        }

        // Reset button
        if (DOM.resetBtn) {
            DOM.resetBtn.addEventListener('click', () => {
                if (confirm('Reset all progress? This cannot be undone.')) {
                    StudentModel.resetProgress(state.student);
                    updateDerivedState();
                    updateUI();
                    Visualization.updateNodeStates(state.derivedState);
                    clearConceptPanel();
                }
            });
        }

        // Export button
        if (DOM.exportBtn) {
            DOM.exportBtn.addEventListener('click', () => {
                const dataStr = StudentModel.exportToJSON(state.student);
                const blob = new Blob([dataStr], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'student_progress.json';
                a.click();
                URL.revokeObjectURL(url);
            });
        }

        // Fit button
        if (DOM.fitBtn) {
            DOM.fitBtn.addEventListener('click', () => {
                Visualization.fit();
            });
        }
    }

    /**
     * Load graph data from JSON
     * @param {string} graphPath - Path to the graph JSON file
     */
    async function loadGraphData(graphPath = 'data/graph.json') {
        try {
            const response = await fetch(graphPath);
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const data = await response.json();
            state.graph.nodes = data.nodes || [];
            state.graph.edges = data.edges || [];
            state.currentGraphPath = graphPath;
            console.log(`Loaded graph: ${state.graph.nodes.length} nodes, ${state.graph.edges.length} edges`);
        } catch (error) {
            console.error('Failed to load graph data:', error);
            showError('Failed to load learning graph. Please ensure the graph file exists.');
        }
    }

    /**
     * Switch to a different learning graph (domain)
     * @param {string} graphPath - Path to the new graph JSON file
     */
    async function switchGraph(graphPath) {
        console.log(`Switching to graph: ${graphPath}`);
        
        // Clear current selection
        clearConceptPanel();
        
        // Hide learning path panel
        DOM.learningPathPanel.classList.add('hidden');
        
        // Load new graph
        await loadGraphData(graphPath);
        
        // Reset student mastery for new domain (or load domain-specific state)
        // For now, we keep the student but they start fresh on new domain
        // In production, you might want domain-specific student states
        
        // Validate new graph
        validateGraph();
        
        // Recompute derived state
        updateDerivedState();
        
        // Destroy old visualization and create new one
        Visualization.destroy();
        initializeVisualization();
        
        // Update UI
        updateUI();
        
        console.log(`Switched to graph: ${graphPath}`);
    }

    /**
     * Load student data from localStorage or JSON file
     */
    function loadStudentData() {
        // Try localStorage first
        state.student = StudentModel.loadStudent('default');
        
        // Initialize threshold slider to current value
        if (DOM.thresholdSlider && state.student.settings) {
            DOM.thresholdSlider.value = state.student.settings.mastery_threshold;
            DOM.thresholdValue.textContent = state.student.settings.mastery_threshold.toFixed(1);
        }
        
        // Initialize sort select
        if (DOM.sortSelect && state.student.settings) {
            DOM.sortSelect.value = state.student.settings.sort_strategy;
        }
        
        console.log('Loaded student data:', state.student.student_id);
    }

    /**
     * Validate the graph structure
     */
    function validateGraph() {
        const { hasCycle, cycleNodes } = GraphAlgorithms.detectCycles(
            state.graph.nodes,
            state.graph.edges
        );
        
        if (hasCycle) {
            console.warn('Cycle detected in graph:', cycleNodes);
            if (DOM.cycleWarning) {
                DOM.cycleWarning.classList.remove('hidden');
                DOM.cycleWarning.textContent = `⚠️ Invalid graph: Cycle detected involving: ${cycleNodes.join(', ')}`;
            }
        } else {
            if (DOM.cycleWarning) {
                DOM.cycleWarning.classList.add('hidden');
            }
        }
    }

    /**
     * Update derived state from current student mastery
     */
    function updateDerivedState() {
        state.derivedState = StudentModel.computeDerivedState(
            state.student,
            state.graph.nodes,
            state.graph.edges
        );
    }

    /**
     * Initialize visualization
     */
    function initializeVisualization() {
        Visualization.initialize(
            'graph-container',
            state.graph.nodes,
            state.graph.edges,
            state.derivedState,
            onNodeClick
        );
        
        // Populate layout select
        if (DOM.layoutSelect) {
            const layouts = Visualization.getAvailableLayouts();
            DOM.layoutSelect.innerHTML = layouts.map(layout => 
                `<option value="${layout}">${layout.charAt(0).toUpperCase() + layout.slice(1)}</option>`
            ).join('');
        }
    }

    /**
     * Handle node click
     * @param {Object} nodeData - Clicked node data
     */
    function onNodeClick(nodeData) {
        const concept = state.graph.nodes.find(n => n.id === nodeData.id);
        if (concept) {
            state.selectedConcept = concept;
            updateConceptPanel(concept);
            DOM.conceptPanel.classList.remove('hidden');
        }
    }

    /**
     * Update the concept detail panel
     * @param {Object} concept - Concept data
     */
    function updateConceptPanel(concept) {
        if (!concept) return;
        
        // Basic info
        DOM.conceptTitle.textContent = concept.label;
        DOM.conceptDescription.textContent = concept.description;
        DOM.conceptDifficulty.textContent = '★'.repeat(concept.difficulty) + '☆'.repeat(5 - concept.difficulty);
        DOM.conceptTags.textContent = concept.tags ? concept.tags.join(', ') : 'None';
        
        // State
        const conceptState = StudentModel.getConceptState(state.student, concept.id, state.derivedState);
        DOM.conceptState.textContent = formatState(conceptState);
        DOM.conceptState.className = `state-badge state-${conceptState}`;
        
        // Prerequisites
        const prereqs = GraphAlgorithms.getDirectPrerequisites(
            concept.id,
            state.graph.nodes,
            state.graph.edges
        );
        DOM.conceptPrereqs.innerHTML = prereqs.length > 0
            ? prereqs.map(p => {
                const node = state.graph.nodes.find(n => n.id === p);
                const mastered = StudentModel.isMastered(state.student, p);
                return `<span class="prereq-tag ${mastered ? 'mastered' : 'not-mastered'}">${node ? node.label : p}</span>`;
            }).join('')
            : '<span class="none">None</span>';
        
        // What this unlocks
        const descendants = GraphAlgorithms.getDescendants(
            concept.id,
            state.graph.nodes,
            state.graph.edges
        );
        // Only show direct dependents, not all descendants
        const directDependents = state.graph.edges
            .filter(e => e.from === concept.id)
            .map(e => e.to);
        DOM.conceptUnlocks.innerHTML = directDependents.length > 0
            ? directDependents.map(d => {
                const node = state.graph.nodes.find(n => n.id === d);
                return `<span class="unlock-tag">${node ? node.label : d}</span>`;
            }).join('')
            : '<span class="none">None</span>';
        
        // Mastery slider
        const mastery = StudentModel.getMastery(state.student, concept.id);
        DOM.masterySlider.value = mastery;
        DOM.masteryValue.textContent = mastery.toFixed(1);
        
        // Toggle button text
        const isMastered = StudentModel.isMastered(state.student, concept.id);
        DOM.toggleMasteryBtn.textContent = isMastered ? 'Mark Not Learned' : 'Mark as Learned';
    }

    /**
     * Format state for display
     */
    function formatState(state) {
        const labels = {
            'mastered': '✓ Mastered',
            'frontier': '→ Ready to Learn',
            'in-progress': '◐ In Progress',
            'blocked': '🔒 Blocked'
        };
        return labels[state] || state;
    }

    /**
     * Clear the concept panel
     */
    function clearConceptPanel() {
        state.selectedConcept = null;
        DOM.conceptPanel.classList.add('hidden');
    }

    /**
     * Update the main UI (stats, frontier list, etc.)
     */
    function updateUI() {
        // Statistics
        const stats = StudentModel.getStatistics(state.student, state.graph.nodes);
        
        DOM.totalConcepts.textContent = stats.totalConcepts;
        DOM.masteredConcepts.textContent = stats.mastered;
        DOM.frontierConcepts.textContent = state.derivedState.frontier.length;
        
        DOM.progressBar.style.width = `${stats.completionPercent}%`;
        DOM.progressPercent.textContent = `${Math.round(stats.completionPercent)}%`;
        
        // Frontier list
        updateFrontierList();
    }

    /**
     * Update the frontier concepts list
     */
    function updateFrontierList() {
        const frontierConcepts = state.derivedState.frontier
            .map(id => state.graph.nodes.find(n => n.id === id))
            .filter(Boolean);
        
        if (frontierConcepts.length === 0) {
            DOM.frontierList.innerHTML = '<div class="empty-message">No concepts ready to learn. Complete some prerequisites first!</div>';
            return;
        }
        
        // Sort by difficulty (ascending by default)
        frontierConcepts.sort((a, b) => (a.difficulty || 0) - (b.difficulty || 0));
        
        DOM.frontierList.innerHTML = frontierConcepts.map(concept => `
            <div class="frontier-item" data-concept-id="${concept.id}">
                <div class="frontier-label">${concept.label}</div>
                <div class="frontier-difficulty">${'★'.repeat(concept.difficulty)}${'☆'.repeat(5 - concept.difficulty)}</div>
            </div>
        `).join('');
        
        // Add click handlers
        DOM.frontierList.querySelectorAll('.frontier-item').forEach(item => {
            item.addEventListener('click', () => {
                const conceptId = item.dataset.conceptId;
                const concept = state.graph.nodes.find(n => n.id === conceptId);
                if (concept) {
                    state.selectedConcept = concept;
                    updateConceptPanel(concept);
                    DOM.conceptPanel.classList.remove('hidden');
                    Visualization.focusNode(conceptId);
                }
            });
        });
    }

    /**
     * Show learning path to a concept
     * @param {string} targetId - Target concept ID
     */
    function showLearningPath(targetId) {
        const path = GraphAlgorithms.computeLearningPath(
            targetId,
            state.graph.nodes,
            state.graph.edges,
            state.student.mastery,
            state.student.settings.mastery_threshold,
            state.student.settings.sort_strategy
        );
        
        if (path.length === 0) {
            alert('You have already mastered this concept and all its prerequisites!');
            return;
        }
        
        // Show panel
        DOM.learningPathPanel.classList.remove('hidden');
        
        // Populate list
        DOM.learningPathList.innerHTML = path.map((id, index) => {
            const concept = state.graph.nodes.find(n => n.id === id);
            const mastery = StudentModel.getMastery(state.student, id);
            return `
                <div class="path-item" data-concept-id="${id}">
                    <span class="path-number">${index + 1}</span>
                    <span class="path-label">${concept ? concept.label : id}</span>
                    <span class="path-mastery">${Math.round(mastery * 100)}%</span>
                </div>
            `;
        }).join('');
        
        // Add click handlers
        DOM.learningPathList.querySelectorAll('.path-item').forEach(item => {
            item.addEventListener('click', () => {
                const conceptId = item.dataset.conceptId;
                Visualization.focusNode(conceptId);
            });
        });
        
        // Highlight path in visualization
        Visualization.highlightLearningPath(path);
    }

    /**
     * Show error message
     * @param {string} message - Error message
     */
    function showError(message) {
        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-message';
        errorDiv.textContent = message;
        document.body.insertBefore(errorDiv, document.body.firstChild);
    }

    // Public API
    return {
        init,
        getState: () => state
    };
})();

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    LearningGraphApp.init();
});
