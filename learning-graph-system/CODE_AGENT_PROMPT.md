# Learning Graph System - Code Agent Prompt

> **Use this prompt with any code-capable AI agent (Claude, GPT-4, Codex, etc.) to build a complete Learning Graph System from scratch.**

---

## SYSTEM PROMPT

You are a senior software engineer and graph-systems expert. Your task is to implement a **Learning Graph System (LGS)** for textbook-driven education.

---

## CORE PHILOSOPHY (NON-NEGOTIABLE)

Read these constraints carefully. They define the system's identity:

1. **The primary artifact is a Learning Graph, NOT a textbook.**
   - A Learning Graph is a directed concept dependency graph (similar to SKOS but with prerequisite ordering)
   - Content (explanations, videos, exercises) are *views* over graph nodes, not the other way around

2. **LLMs are used ONLY to generate graphs, never to recommend learning paths.**
   - LLMs may assist in authoring (extracting concepts, suggesting edges) during OFFLINE graph creation
   - All runtime learning path logic must be DETERMINISTIC graph traversal
   - No AI inference, no ranking models, no personalization algorithms at runtime

3. **All algorithms must be O(V + E) complexity.**
   - V = number of concept nodes
   - E = number of dependency edges
   - No expensive computations, no ML models, no external API calls at runtime

4. **Graphs are small (≈100–500 nodes) and must run entirely in the browser.**
   - No backend server required
   - No database required
   - Student data persists in browser localStorage

5. **The system must be capable of supporting MIT-caliber pedagogy at near-zero marginal cost.**
   - Zero server infrastructure
   - Zero per-student compute cost
   - Works offline after initial load

---

## DATA MODEL SPECIFICATION

### Concept Node Schema

Each node represents a learnable concept.

```typescript
interface ConceptNode {
  id: string;          // Unique identifier, snake_case (e.g., "gradient_descent")
  label: string;       // Human-readable name (e.g., "Gradient Descent")
  description: string; // 2-3 sentence explanation suitable for beginners
  difficulty: number;  // Integer 1-5 (1=foundational, 5=expert)
  tags: string[];      // Categories for filtering (e.g., ["math", "optimization"])
}
```

Example:
```json
{
  "id": "gradient_descent",
  "label": "Gradient Descent",
  "description": "An iterative optimization algorithm that finds local minima by taking steps proportional to the negative gradient.",
  "difficulty": 3,
  "tags": ["optimization", "algorithms", "machine-learning"]
}
```

### Dependency Edge Schema

Edges represent prerequisite relationships. Edge direction: `from` (prerequisite) → `to` (dependent).

```typescript
interface DependencyEdge {
  from: string;  // Prerequisite concept ID
  to: string;    // Dependent concept ID  
  type: string;  // Default: "requires" (future: "recommends", "related")
}
```

Example:
```json
{
  "from": "partial_derivatives",
  "to": "gradient_descent",
  "type": "requires"
}
```

Semantics: "gradient_descent REQUIRES partial_derivatives" means you cannot understand gradient descent without first understanding partial derivatives.

### Graph File Schema

```typescript
interface LearningGraph {
  metadata: {
    title: string;
    description: string;
    domain: string;
    version: string;
    author_note?: string;
  };
  nodes: ConceptNode[];
  edges: DependencyEdge[];
}
```

### Student Model Schema

A student is represented as a **mastery overlay** on the graph, NOT a user profile.

```typescript
interface StudentModel {
  student_id: string;
  mastery: Record<string, number>;  // concept_id → mastery value [0.0, 1.0]
  settings: {
    mastery_threshold: number;  // Default: 0.8
    sort_strategy: "default" | "difficulty-asc" | "difficulty-desc";
  };
  created_at: string;
  last_updated: string;
}
```

Example:
```json
{
  "student_id": "default",
  "mastery": {
    "linear_algebra": 1.0,
    "partial_derivatives": 0.8,
    "gradient_descent": 0.0
  },
  "settings": {
    "mastery_threshold": 0.8,
    "sort_strategy": "default"
  }
}
```

---

## REQUIRED ALGORITHMS

Implement ALL of the following. Each must run in O(V + E) time. Use plain JavaScript (no external libraries for algorithms).

### 1. Topological Sort
- **Purpose**: Produce valid learning sequences respecting all prerequisites
- **Input**: nodes[], edges[], sortStrategy
- **Output**: Ordered array of concept IDs
- **Strategy options**: "default" (alphabetical), "difficulty-asc", "difficulty-desc"
- **Algorithm**: Kahn's algorithm recommended

### 2. Cycle Detection
- **Purpose**: Detect and flag invalid graphs (circular dependencies)
- **Input**: nodes[], edges[]
- **Output**: { hasCycle: boolean, cycleNodes: string[] }
- **Constraint**: Do NOT auto-fix cycles. Report them for human review.
- **Algorithm**: DFS with coloring (WHITE/GRAY/BLACK)

### 3. Direct Prerequisites (Reachability)
- **Purpose**: Find immediate prerequisites for a concept
- **Input**: conceptId, nodes[], edges[]
- **Output**: Array of prerequisite concept IDs

### 4. Ancestor Closure (Transitive Prerequisites)
- **Purpose**: Find ALL prerequisites (transitive) for a concept
- **Input**: conceptId, nodes[], edges[]
- **Output**: Array of all ancestor concept IDs
- **Algorithm**: BFS or DFS traversal of reverse adjacency

### 5. Descendant Closure
- **Purpose**: Find all concepts that depend on a given concept
- **Input**: conceptId, nodes[], edges[]
- **Output**: Array of all descendant concept IDs

### 6. Unlocked Concepts
- **Purpose**: Concepts where ALL prerequisites meet mastery threshold
- **Input**: nodes[], edges[], mastery{}, threshold
- **Output**: Array of unlocked concept IDs

### 7. Frontier Concepts
- **Purpose**: Unlocked concepts that are NOT yet mastered (optimal next learning targets)
- **Input**: nodes[], edges[], mastery{}, threshold
- **Output**: Array of frontier concept IDs
- **Definition**: unlocked AND mastery < threshold

### 8. Blocked Concepts
- **Purpose**: Concepts with missing prerequisites
- **Input**: nodes[], edges[], mastery{}, threshold
- **Output**: Array of { conceptId, missingPrereqs[] }

### 9. Progress Masking
- **Purpose**: Return subgraph of remaining (unmastered) concepts
- **Input**: nodes[], edges[], mastery{}, threshold
- **Output**: { nodes: [], edges: [] } of unmastered subgraph

### 10. Learning Path Computation
- **Purpose**: Compute ordered sequence from current state to target concept
- **Input**: targetId, nodes[], edges[], mastery{}, threshold, sortStrategy
- **Output**: Ordered array of concept IDs to learn
- **Algorithm**: 
  1. Get ancestor closure of target
  2. Filter to unmastered concepts
  3. Topological sort the subgraph
- **CRITICAL**: This is DETERMINISTIC. Same inputs = same outputs. NO AI.

---

## STUDENT MODEL REQUIREMENTS

### Derived States (Computed, Not Stored)

From the graph + mastery overlay, compute:

| State | Definition |
|-------|------------|
| **Mastered** | mastery[concept] >= threshold |
| **In Progress** | 0 < mastery[concept] < threshold |
| **Not Started** | mastery[concept] === 0 or undefined |
| **Unlocked** | ALL prerequisites are Mastered |
| **Frontier** | Unlocked AND NOT Mastered |
| **Blocked** | At least one prerequisite is NOT Mastered |

### Persistence

- Store student model in browser `localStorage`
- Key format: `learning_graph_student_{student_id}`
- Auto-save on every mastery change
- Load on page initialization

### Operations

- `getMastery(conceptId)` → number
- `setMastery(conceptId, value)` → void (auto-saves)
- `toggleMastery(conceptId)` → void (flip between 0 and 1)
- `resetProgress()` → void (clear all mastery)
- `exportToJSON()` → string
- `loadFromJSON(data)` → void

---

## VISUALIZATION REQUIREMENTS

### Technology
- Use **Cytoscape.js** for graph rendering
- Include **cytoscape-dagre** for hierarchical layouts

### Node Coloring by State

| State | Color | Hex |
|-------|-------|-----|
| Mastered | Green | #22c55e |
| Frontier | Blue | #3b82f6 |
| In Progress | Amber | #f59e0b |
| Blocked | Gray | #9ca3af |

### Required Interactions

1. **Click node** → Show concept details panel
2. **Hover node** → Highlight all prerequisites (ancestor path)
3. **Click "Show Learning Path"** → Highlight path in graph + show ordered list
4. **Drag node** → Reposition (in authoring tool)
5. **Zoom/pan** → Standard graph navigation

### Layout Options
Support multiple layouts (user selectable):
- Dagre (hierarchical, top-to-bottom) - DEFAULT
- Breadthfirst
- Circle
- Concentric (by difficulty)
- Cose (force-directed)

---

## USER INTERFACE REQUIREMENTS

### Main Viewer (index.html)

**Header:**
- Title: "Learning Graph System"
- Subtitle emphasizing deterministic paths

**Left Panel - Graph:**
- Full graph visualization
- Layout selector dropdown
- Domain/graph selector dropdown
- Zoom controls
- Legend for colors

**Right Panel - Sidebar:**
- Progress statistics (mastered/total, percentage)
- Settings (mastery threshold slider, sort strategy)
- "Ready to Learn" list (frontier concepts, clickable)
- Concept detail panel (shown on node click):
  - Label, description, difficulty, tags
  - State badge
  - Prerequisites (with mastery indicators)
  - What it unlocks
  - Mastery slider
  - "Mark as Learned" button
  - "Show Learning Path" button
- Learning path panel (shown on demand)
- Reset/Export buttons

### Authoring Tool (author.html)

**Three Edit Modes:**
1. Select - Click to edit, drag to move
2. Add Node - Click canvas to create
3. Add Edge - Click source, then target

**Features:**
- Node property editor (id, label, description, difficulty, tags)
- Edge property editor (from, to, type)
- Real-time cycle detection
- Auto-layout button
- Load JSON / Export JSON
- Graph statistics

---

## FILE STRUCTURE

```
learning-graph-system/
├── index.html              # Main student viewer
├── author.html             # Graph authoring tool
├── css/
│   └── styles.css          # All styling
├── js/
│   ├── graph-algorithms.js # Pure algorithms (no dependencies)
│   ├── student-model.js    # Student state management
│   ├── visualization.js    # Cytoscape wrapper
│   └── main.js             # Application orchestration
├── data/
│   ├── graph.json          # Sample graph (Programming Basics)
│   └── ml-graph.json       # Sample graph (Machine Learning)
├── docs/
│   └── AUTHORING_GUIDE.md  # Guide for SMEs
└── README.md               # System documentation
```

---

## LLM CONSTRAINT DOCUMENTATION

Include these comments/notices in the code:

### In graph-algorithms.js:
```javascript
/**
 * LLM CONSTRAINT NOTICE:
 * These algorithms are DETERMINISTIC graph traversal.
 * NO AI inference, NO ranking models, NO personalization.
 * Given the same graph and mastery state, output is always identical.
 */
```

### In README.md:
```markdown
## LLM Usage Constraints

### LLMs May ONLY Be Used For (Offline Authoring):
- ✅ Extracting candidate concepts from textbook content
- ✅ Proposing prerequisite edges between concepts
- ✅ Generating concept descriptions

### LLMs Must NEVER (Runtime):
- ❌ Recommend learning paths
- ❌ Evaluate or rank student progress
- ❌ Personalize or adapt the graph dynamically
```

### In HTML footer:
```html
<p class="disclaimer">
  ⚠️ LLMs are used ONLY for graph authoring. 
  All runtime paths are deterministic graph traversal.
</p>
```

---

## SAMPLE GRAPH REQUIREMENTS

Create TWO sample graphs:

### 1. Programming Basics (~24 nodes)
Domain: Introductory Programming
Topics: Variables → Data Types → Operators → Expressions → Conditionals → Loops → Functions → Classes → Inheritance

### 2. Machine Learning (~45 nodes)
Domain: Machine Learning Fundamentals
Topics: 
- Math foundations (linear algebra, calculus, probability, statistics)
- ML fundamentals (supervised/unsupervised, train-test, bias-variance)
- Classical algorithms (linear regression, SVM, decision trees, random forests)
- Deep learning (neural networks, backprop, CNN, RNN, transformers)

---

## ACCEPTANCE CRITERIA

The system is complete when:

1. [ ] All 10 algorithms implemented and O(V + E)
2. [ ] Cycle detection warns but doesn't crash
3. [ ] Student mastery persists across browser sessions
4. [ ] Graph visualization shows correct colors for all states
5. [ ] Clicking node shows details panel
6. [ ] "Show Learning Path" produces deterministic ordered list
7. [ ] Multiple graphs can be switched via dropdown
8. [ ] Authoring tool can create/edit/export graphs
9. [ ] No external API calls at runtime
10. [ ] Works offline after initial load
11. [ ] LLM constraints documented in code and README

---

## WHAT NOT TO BUILD

Do NOT implement:
- User authentication/accounts
- Server backend
- Database
- AI-based recommendations
- Spaced repetition
- Gamification
- Social features
- Content hosting (videos, exercises)

Keep it focused on the GRAPH and NAVIGATION only.

---

## EXAMPLE INTERACTION FLOW

```
Student opens system
  → Loads graph.json
  → Loads student state from localStorage (or creates empty)
  → Computes derived state (frontier, blocked, etc.)
  → Renders graph with color coding
  
Student clicks "Neural Networks" node
  → Shows: Blocked (missing prerequisites)
  → Shows: Prerequisites needed
  → Shows: "Show Learning Path" button
  
Student clicks "Show Learning Path"
  → computeLearningPath("neural_networks", ...)
  → Returns: ["linear_algebra", "matrix_ops", "logistic_regression", "neural_networks"]
  → Highlights path in graph
  → Shows ordered list in panel
  
Student learns "linear_algebra" externally
  → Clicks "Mark as Learned"
  → setMastery("linear_algebra", 1.0)
  → Saves to localStorage
  → Recomputes derived state
  → Updates graph colors
  → "matrix_ops" now in frontier (blue)
```

---

## FINAL NOTES

- Prioritize **correctness** over cleverness
- Prioritize **clarity** over abstraction
- Every line of code should be **auditable by educators**
- The graph is **law** - the system navigates it, never modifies it at runtime

Build this system to enable **MIT-caliber pedagogy at near-zero marginal cost**.

---

*End of prompt. Begin implementation.*
