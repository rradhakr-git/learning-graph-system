/**
 * Learning Graph System - Student Model
 * 
 * PEDAGOGICAL INTENT:
 * A student is represented as a MASTERY OVERLAY on the learning graph.
 * This is NOT a user profile or preference system.
 * 
 * The student model tracks:
 * - Which concepts have been mastered (mastery values 0-1)
 * - Derived states computed deterministically from the graph
 * 
 * LLM CONSTRAINT NOTICE:
 * Student progress is NEVER evaluated by AI.
 * All derived states (unlocked, frontier, blocked) come from graph algorithms.
 */

const StudentModel = (function() {
    'use strict';

    const STORAGE_KEY = 'learning_graph_student';
    const DEFAULT_THRESHOLD = 0.8;

    /**
     * Create a new student model
     * @param {string} studentId - Unique student identifier
     * @returns {Object} - Student model object
     */
    function createStudent(studentId) {
        return {
            student_id: studentId,
            mastery: {},
            created_at: new Date().toISOString(),
            last_updated: new Date().toISOString(),
            settings: {
                mastery_threshold: DEFAULT_THRESHOLD,
                sort_strategy: 'default'
            }
        };
    }

    /**
     * Load student from localStorage or create new
     * @param {string} studentId - Student identifier
     * @returns {Object} - Student model
     */
    function loadStudent(studentId = 'default') {
        try {
            const stored = localStorage.getItem(`${STORAGE_KEY}_${studentId}`);
            if (stored) {
                const student = JSON.parse(stored);
                // Ensure settings exist (migration for old data)
                if (!student.settings) {
                    student.settings = {
                        mastery_threshold: DEFAULT_THRESHOLD,
                        sort_strategy: 'default'
                    };
                }
                return student;
            }
        } catch (e) {
            console.warn('Failed to load student from localStorage:', e);
        }
        return createStudent(studentId);
    }

    /**
     * Save student to localStorage
     * @param {Object} student - Student model to save
     */
    function saveStudent(student) {
        try {
            student.last_updated = new Date().toISOString();
            localStorage.setItem(
                `${STORAGE_KEY}_${student.student_id}`,
                JSON.stringify(student)
            );
        } catch (e) {
            console.warn('Failed to save student to localStorage:', e);
        }
    }

    /**
     * Load student from JSON object (e.g., from file)
     * @param {Object} jsonData - Student data from JSON
     * @returns {Object} - Student model
     */
    function loadFromJSON(jsonData) {
        const student = {
            student_id: jsonData.student_id || 'imported',
            mastery: jsonData.mastery || {},
            created_at: jsonData.created_at || new Date().toISOString(),
            last_updated: new Date().toISOString(),
            settings: jsonData.settings || {
                mastery_threshold: DEFAULT_THRESHOLD,
                sort_strategy: 'default'
            }
        };
        return student;
    }

    /**
     * Get mastery value for a concept
     * @param {Object} student - Student model
     * @param {string} conceptId - Concept ID
     * @returns {number} - Mastery value [0,1], defaults to 0
     */
    function getMastery(student, conceptId) {
        return student.mastery[conceptId] || 0;
    }

    /**
     * Set mastery value for a concept
     * @param {Object} student - Student model
     * @param {string} conceptId - Concept ID
     * @param {number} value - Mastery value [0,1]
     * @param {boolean} persist - Whether to save to localStorage
     * @returns {Object} - Updated student model
     */
    function setMastery(student, conceptId, value, persist = true) {
        // Clamp value to [0, 1]
        const clampedValue = Math.max(0, Math.min(1, value));
        student.mastery[conceptId] = clampedValue;
        
        if (persist) {
            saveStudent(student);
        }
        
        return student;
    }

    /**
     * Toggle mastery between 0 and 1 (quick master/unmaster)
     * @param {Object} student - Student model
     * @param {string} conceptId - Concept ID
     * @param {boolean} persist - Whether to save to localStorage
     * @returns {Object} - Updated student model
     */
    function toggleMastery(student, conceptId, persist = true) {
        const current = getMastery(student, conceptId);
        const threshold = student.settings.mastery_threshold;
        
        // If below threshold, set to 1.0; otherwise set to 0
        const newValue = current < threshold ? 1.0 : 0;
        return setMastery(student, conceptId, newValue, persist);
    }

    /**
     * Mark a concept as fully mastered
     * @param {Object} student - Student model
     * @param {string} conceptId - Concept ID
     * @param {boolean} persist - Whether to save to localStorage
     * @returns {Object} - Updated student model
     */
    function markMastered(student, conceptId, persist = true) {
        return setMastery(student, conceptId, 1.0, persist);
    }

    /**
     * Mark a concept as not started
     * @param {Object} student - Student model
     * @param {string} conceptId - Concept ID
     * @param {boolean} persist - Whether to save to localStorage
     * @returns {Object} - Updated student model
     */
    function markNotStarted(student, conceptId, persist = true) {
        return setMastery(student, conceptId, 0, persist);
    }

    /**
     * Check if a concept is mastered (meets threshold)
     * @param {Object} student - Student model
     * @param {string} conceptId - Concept ID
     * @returns {boolean} - True if mastered
     */
    function isMastered(student, conceptId) {
        return getMastery(student, conceptId) >= student.settings.mastery_threshold;
    }

    /**
     * Check if a concept is in progress (started but not mastered)
     * @param {Object} student - Student model
     * @param {string} conceptId - Concept ID
     * @returns {boolean} - True if in progress
     */
    function isInProgress(student, conceptId) {
        const mastery = getMastery(student, conceptId);
        return mastery > 0 && mastery < student.settings.mastery_threshold;
    }

    /**
     * Compute derived student state from graph
     * 
     * PEDAGOGICAL INTENT:
     * All derived states are computed deterministically from the graph.
     * NO AI inference or ranking is used.
     * 
     * @param {Object} student - Student model
     * @param {Array} nodes - Graph nodes
     * @param {Array} edges - Graph edges
     * @returns {Object} - Derived state with unlocked, frontier, blocked, mastered
     */
    function computeDerivedState(student, nodes, edges) {
        const threshold = student.settings.mastery_threshold;
        
        const unlocked = GraphAlgorithms.getUnlockedConcepts(
            nodes, edges, student.mastery, threshold
        );
        
        const frontier = GraphAlgorithms.getFrontierConcepts(
            nodes, edges, student.mastery, threshold
        );
        
        const blocked = GraphAlgorithms.getBlockedConcepts(
            nodes, edges, student.mastery, threshold
        );
        
        const mastered = nodes
            .filter(n => isMastered(student, n.id))
            .map(n => n.id);
        
        const inProgress = nodes
            .filter(n => isInProgress(student, n.id))
            .map(n => n.id);
        
        return {
            unlocked,
            frontier,
            blocked,
            mastered,
            inProgress,
            totalConcepts: nodes.length,
            masteredCount: mastered.length,
            progress: nodes.length > 0 ? mastered.length / nodes.length : 0
        };
    }

    /**
     * Get concept state for visualization
     * @param {Object} student - Student model
     * @param {string} conceptId - Concept ID
     * @param {Object} derivedState - Pre-computed derived state
     * @returns {string} - State: 'mastered', 'frontier', 'in-progress', 'blocked'
     */
    function getConceptState(student, conceptId, derivedState) {
        if (derivedState.mastered.includes(conceptId)) {
            return 'mastered';
        }
        if (derivedState.frontier.includes(conceptId)) {
            return 'frontier';
        }
        if (derivedState.inProgress.includes(conceptId)) {
            return 'in-progress';
        }
        return 'blocked';
    }

    /**
     * Update mastery threshold setting
     * @param {Object} student - Student model
     * @param {number} threshold - New threshold value
     * @param {boolean} persist - Whether to save to localStorage
     * @returns {Object} - Updated student model
     */
    function setMasteryThreshold(student, threshold, persist = true) {
        student.settings.mastery_threshold = Math.max(0, Math.min(1, threshold));
        if (persist) {
            saveStudent(student);
        }
        return student;
    }

    /**
     * Update sort strategy setting
     * @param {Object} student - Student model
     * @param {string} strategy - 'default', 'difficulty-asc', 'difficulty-desc'
     * @param {boolean} persist - Whether to save to localStorage
     * @returns {Object} - Updated student model
     */
    function setSortStrategy(student, strategy, persist = true) {
        const validStrategies = ['default', 'difficulty-asc', 'difficulty-desc'];
        if (validStrategies.includes(strategy)) {
            student.settings.sort_strategy = strategy;
            if (persist) {
                saveStudent(student);
            }
        }
        return student;
    }

    /**
     * Reset all mastery values to 0
     * @param {Object} student - Student model
     * @param {boolean} persist - Whether to save to localStorage
     * @returns {Object} - Updated student model
     */
    function resetProgress(student, persist = true) {
        student.mastery = {};
        if (persist) {
            saveStudent(student);
        }
        return student;
    }

    /**
     * Export student data as JSON string
     * @param {Object} student - Student model
     * @returns {string} - JSON string
     */
    function exportToJSON(student) {
        return JSON.stringify(student, null, 2);
    }

    /**
     * Get summary statistics
     * @param {Object} student - Student model
     * @param {Array} nodes - Graph nodes
     * @returns {Object} - Statistics object
     */
    function getStatistics(student, nodes) {
        const threshold = student.settings.mastery_threshold;
        let mastered = 0;
        let inProgress = 0;
        let notStarted = 0;
        let totalMastery = 0;
        
        nodes.forEach(node => {
            const m = getMastery(student, node.id);
            totalMastery += m;
            
            if (m >= threshold) {
                mastered++;
            } else if (m > 0) {
                inProgress++;
            } else {
                notStarted++;
            }
        });
        
        return {
            totalConcepts: nodes.length,
            mastered,
            inProgress,
            notStarted,
            averageMastery: nodes.length > 0 ? totalMastery / nodes.length : 0,
            completionPercent: nodes.length > 0 ? (mastered / nodes.length) * 100 : 0
        };
    }

    // Public API
    return {
        createStudent,
        loadStudent,
        saveStudent,
        loadFromJSON,
        getMastery,
        setMastery,
        toggleMastery,
        markMastered,
        markNotStarted,
        isMastered,
        isInProgress,
        computeDerivedState,
        getConceptState,
        setMasteryThreshold,
        setSortStrategy,
        resetProgress,
        exportToJSON,
        getStatistics
    };
})();

// Export for Node.js environments (testing)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = StudentModel;
}
