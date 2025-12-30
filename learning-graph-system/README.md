# Learning Graph System

A browser-based educational system that uses **directed concept dependency graphs** to enable deterministic learning path computation.

## Inspiration

This project was created as an exploration of ideas discussed in a LinkedIn exchange with [Dan McCreary](https://www.linkedin.com/in/danmccreary/), who advocates for using Learning Graphs as the foundation for scalable, transparent educational systems. His vision: **"MIT-caliber education for every student on Earth for a penny a day"** by using simple graph algorithms (instead of LLMs) to recommend learning paths.

Key insight from that discussion: Learning Graphs are concept graphs (like SKOS) with concept order dependency tracking. LLMs generate the graphs offline, but deterministic graph algorithms compute learning paths - ensuring transparency, reproducibility, and near-zero marginal cost.

See Dan's example: [Learning Graph Viewer for Automating Instructional Design](https://dmccreary.github.io/automating-instructional-design/sims/graph-viewer/main.html)

## What is a Learning Graph?

A **Learning Graph** is a directed acyclic graph (DAG) where:

- **Nodes** represent learnable concepts (e.g., "Variables", "Functions", "Classes")
- **Edges** represent prerequisite relationships (e.g., "Functions" requires "Variables")

This is similar to SKOS (Simple Knowledge Organization System) but with explicit **prerequisite ordering** for pedagogy.

### Key Principle: Graph-First Design

The Learning Graph is the **primary artifact**, not the textbook. Content (explanations, exercises, videos) are *views* over graph nodes. This inverts the traditional model where content comes first and structure is an afterthought.

```
Traditional:  Textbook → Chapters → Concepts (implicit structure)
Graph-First:  Learning Graph → Content attached to nodes (explicit structure)
```

## Why Constrain LLM Usage?

### LLMs May ONLY Be Used For:
- ✅ Extracting candidate concepts from textbook content (offline)
- ✅ Proposing prerequisite edges between concepts (offline)  
- ✅ Generating concept descriptions (offline)

### LLMs Must NEVER:
- ❌ Recommend learning paths at runtime
- ❌ Evaluate or rank student progress
- ❌ Personalize or adapt the graph dynamically

### Rationale

1. **Transparency**: Students and educators must understand WHY a path is recommended. "The AI suggested it" is not pedagogically acceptable.

2. **Reproducibility**: Given the same graph and mastery state, two students must receive identical path recommendations.

3. **Auditability**: Prerequisites are expert-curated knowledge. LLM hallucinations in path computation could misdirect learners.

4. **Scalability**: Graph traversal is O(V+E). LLM inference is expensive. We want MIT-caliber pedagogy at near-zero marginal cost.

## How Learning Paths Are Computed

All paths are computed using **deterministic graph algorithms**:

### 1. Topological Sort
Produces valid learning sequences respecting all prerequisites.
```
Input:  Graph + Strategy (default/difficulty-asc/difficulty-desc)
Output: Ordered list of all concepts
```

### 2. Ancestor Closure
Finds ALL prerequisites (transitive) for a target concept.
```
Input:  Target concept ID
Output: Set of all ancestor concept IDs
```

### 3. Frontier Detection
Identifies concepts the student CAN learn next (all prereqs satisfied).
```
Input:  Graph + Student mastery + Threshold
Output: List of "unlocked but not mastered" concept IDs
```

### 4. Learning Path Computation
Computes the ordered sequence to reach a target concept.
```
Input:  Target concept + Graph + Student mastery + Threshold
Output: Ordered list of concepts to learn (unmastered prereqs + target)
```

**All algorithms run in O(V + E) time** where V = nodes, E = edges.

## Data Model

### Concept Node
```json
{
  "id": "functions",
  "label": "Functions",
  "description": "Reusable blocks of code...",
  "difficulty": 3,
  "tags": ["modularity", "abstraction"]
}
```

### Dependency Edge
```json
{
  "from": "variables",
  "to": "functions",
  "type": "requires"
}
```

### Student Model (Graph Overlay)
```json
{
  "student_id": "s123",
  "mastery": {
    "variables": 1.0,
    "data_types": 0.8,
    "functions": 0.0
  },
  "settings": {
    "mastery_threshold": 0.8,
    "sort_strategy": "default"
  }
}
```

## Running the System

### Option 1: Local File Server

```bash
cd learning-graph-system
python -m http.server 8000
# Open http://localhost:8000
```

### Option 2: VS Code Live Server

1. Install the "Live Server" extension
2. Right-click `index.html` → "Open with Live Server"

### Option 3: Any Static File Server

The system is pure HTML/CSS/JS with no build step. Serve the directory with any static file server.

## Project Structure

```
learning-graph-system/
├── index.html              # Main entry point
├── author.html             # Authoring interface
├── README.md               # This file
├── LICENSE                 # MIT License
├── AUTHORING_GUIDE.md      # Guide for creating learning graphs
├── CODE_AGENT_PROMPT.md    # Prompt for code agents
├── css/
│   └── styles.css          # UI styling
├── js/
│   ├── graph-algorithms.js # Pure graph algorithms (O(V+E))
│   ├── student-model.js    # Student mastery overlay
│   ├── visualization.js    # Cytoscape.js rendering
│   └── main.js             # Application orchestration
└── data/
    ├── graph.json          # Sample learning graph (Programming Basics)
    ├── ml-graph.json       # Machine learning concepts graph
    └── student.json        # Sample student state
```

## Implemented Algorithms

| Algorithm | Purpose | Complexity |
|-----------|---------|------------|
| `topologicalSort()` | Valid learning sequences | O(V + E) |
| `getDirectPrerequisites()` | Immediate prerequisites | O(V + E) |
| `getAncestorClosure()` | All transitive prerequisites | O(V + E) |
| `getDescendants()` | What a concept unlocks | O(V + E) |
| `detectCycles()` | Graph validation | O(V + E) |
| `getUnlockedConcepts()` | Concepts student can attempt | O(V + E) |
| `getFrontierConcepts()` | Optimal next learning targets | O(V + E) |
| `getBlockedConcepts()` | What's blocking progress | O(V + E) |
| `getProgressMaskedGraph()` | Remaining work subgraph | O(V + E) |
| `computeLearningPath()` | Path to target concept | O(V + E) |

## User Interface

### Visualization
- Cytoscape.js graph rendering
- Multiple layout options (Dagre, Breadthfirst, Circle, Concentric, Cose)
- Color-coded nodes by mastery state:
  - 🟢 Green: Mastered
  - 🔵 Blue: Frontier (ready to learn)
  - 🟡 Amber: In Progress
  - ⚫ Gray: Blocked

### Interactions
- Click node to see details
- Hover to highlight prerequisites
- Click "Show Learning Path" for deterministic path to target
- Adjust mastery threshold (configurable)
- Choose topological sort strategy
- Progress persists to localStorage

## Extending the System

### Adding a New Graph

Create a new `graph.json` with:
```json
{
  "metadata": { "title": "...", "description": "..." },
  "nodes": [ /* concept nodes */ ],
  "edges": [ /* dependency edges */ ]
}
```

### Integration Points

The system is modular for future integration with:
- **OpenNotebook**: Attach content to graph nodes
- **Assessment Systems**: Update mastery based on quiz results
- **LMS Platforms**: Import/export student progress

## Philosophy Summary

| Aspect | This System | Traditional LMS |
|--------|-------------|-----------------|
| Primary Artifact | Learning Graph | Content/Textbook |
| Path Computation | Deterministic traversal | AI/heuristic |
| Personalization | Mastery overlay on fixed graph | Dynamic content |
| Transparency | Full (inspect the graph) | Black box |
| Cost per student | Near-zero (browser-only) | Server infrastructure |

---

**Built for MIT-caliber pedagogy at near-zero marginal cost.**

*LLMs author the graph. Algorithms navigate it. Students learn from it.*
