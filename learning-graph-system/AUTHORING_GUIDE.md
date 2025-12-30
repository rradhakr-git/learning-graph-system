# Learning Graph Authoring Guide

A practical guide for subject matter experts (SMEs) to create high-quality learning graphs.

## Overview

A Learning Graph is a **directed acyclic graph (DAG)** where:
- **Nodes** = Learnable concepts
- **Edges** = Prerequisite relationships ("A is required before B")

Your goal: Create a graph that accurately represents the **dependency structure** of knowledge in your domain.

---

## Step 1: Identify Concepts (Nodes)

### What Makes a Good Concept?

| Good Concept | Poor Concept |
|--------------|--------------|
| Specific, teachable unit | Too broad or vague |
| Takes 15-60 minutes to learn | Takes 5 minutes or 5 hours |
| Can be assessed independently | Cannot be tested |
| Has clear prerequisites | Floating/isolated |

### Concept Granularity Guidelines

**Too Coarse:**
```
"Machine Learning" → Too broad, should be 20+ nodes
```

**Too Fine:**
```
"The += Operator" → Too narrow, combine into "Operators"
```

**Just Right:**
```
"Gradient Descent" → Teachable, testable, has clear prerequisites
```

### Extracting Concepts from a Textbook

1. **Start with chapter headings** - These are candidate top-level concepts
2. **Look at section headings** - These are often good node candidates
3. **Identify key terms** in bold or defined in glossaries
4. **Consider learning objectives** - Each objective may be a concept

### Concept Template

```json
{
  "id": "snake_case_unique_id",
  "label": "Human Readable Name",
  "description": "2-3 sentence explanation a beginner can understand",
  "difficulty": 3,
  "tags": ["category1", "category2"]
}
```

### Difficulty Scale

| Level | Meaning | Example |
|-------|---------|---------|
| 1 | Foundational, no background needed | "Variables" |
| 2 | Builds on basics | "Loops" |
| 3 | Intermediate complexity | "Recursion" |
| 4 | Advanced, multiple prerequisites | "Neural Networks" |
| 5 | Expert level, deep prerequisites | "Transformers" |

### Tags Strategy

Use 2-4 tags per concept for:
- **Category**: `math`, `programming`, `algorithms`
- **Topic**: `optimization`, `classification`, `data-structures`
- **Level**: `foundations`, `advanced`

---

## Step 2: Define Prerequisites (Edges)

### The Golden Rule

> **An edge from A to B means: "You cannot understand B without first understanding A"**

### Testing Prerequisite Validity

Ask yourself:
1. Can a student who doesn't know A successfully learn B? If yes, no edge needed.
2. Would teaching B require explaining A first? If yes, add edge.
3. Is this a "nice to know" or "must know"? Only "must know" gets an edge.

### Common Mistakes

❌ **Over-connecting**: Not every related concept needs an edge
```
"Variables" → "Machine Learning"  // Too distant
```

❌ **Redundant edges**: If A→B→C, you don't need A→C
```
"Calculus" → "Partial Derivatives" → "Gradients"
"Calculus" → "Gradients"  // Redundant! Remove this
```

❌ **Cycles**: A→B→C→A is invalid (impossible to learn)

### Edge Template

```json
{
  "from": "prerequisite_concept_id",
  "to": "dependent_concept_id",
  "type": "requires"
}
```

---

## Step 3: Validate Your Graph

### Structural Checks

1. **No cycles** - The system will warn you
2. **No orphans** - Every node should be reachable or reach something
3. **Multiple entry points** - Several nodes with no prerequisites (starting points)
4. **Clear endpoints** - Advanced topics at the "leaves"

### Pedagogical Checks

1. **Topological sort produces sensible order** - Would this sequence make sense in a course?
2. **Difficulty increases along paths** - Prerequisites should be easier than dependents
3. **No giant leaps** - If difficulty jumps by 2+, consider adding intermediate concepts

### Coverage Checks

1. **All textbook content mapped** - No orphan content without a node
2. **No missing prerequisites** - Walk through each concept and ask "what must I know first?"
3. **Balanced depth** - Similar-level topics should have similar graph depth

---

## Step 4: Using LLMs for Authoring

### Appropriate LLM Uses ✅

**Concept Extraction:**
```
Prompt: "Given this textbook chapter on Neural Networks, 
list the key concepts that should be taught. For each concept,
provide: name, 2-sentence description, difficulty (1-5), 
and 2-3 tags."
```

**Prerequisite Suggestion:**
```
Prompt: "Given these ML concepts: [list], suggest which 
concepts are prerequisites for which. Format as edges: 
{from: 'prereq', to: 'dependent'}. Only include NECESSARY
prerequisites, not related concepts."
```

**Description Generation:**
```
Prompt: "Write a beginner-friendly 2-3 sentence description
of 'Gradient Descent' suitable for a student who knows 
calculus but not optimization."
```

### Inappropriate LLM Uses ❌

- ❌ "Recommend a learning path for this student"
- ❌ "Rank concepts by importance"
- ❌ "Adapt the graph based on student performance"

### Review LLM Output

LLMs will:
- Over-generate edges (they see connections everywhere)
- Miss domain-specific prerequisites
- Hallucinate non-existent concepts

**Always have a domain expert review and prune LLM suggestions.**

---

## Step 5: Graph File Format

### Complete Example

```json
{
  "metadata": {
    "title": "Your Domain Name",
    "description": "Brief description of what this graph covers",
    "version": "1.0.0",
    "domain": "Category",
    "author_note": "LLM authoring constraints apply"
  },
  "nodes": [
    {
      "id": "concept_a",
      "label": "Concept A",
      "description": "Description here",
      "difficulty": 1,
      "tags": ["tag1"]
    },
    {
      "id": "concept_b",
      "label": "Concept B", 
      "description": "Description here",
      "difficulty": 2,
      "tags": ["tag1", "tag2"]
    }
  ],
  "edges": [
    {
      "from": "concept_a",
      "to": "concept_b",
      "type": "requires"
    }
  ]
}
```

### ID Naming Convention

- Use `snake_case`
- Be specific but concise
- Examples: `gradient_descent`, `linear_algebra_basics`, `train_test_split`

---

## Checklist Before Publishing

- [ ] All concepts have unique IDs
- [ ] All concepts have descriptions a beginner can understand
- [ ] Difficulty ratings are consistent across the graph
- [ ] Every edge represents a TRUE prerequisite
- [ ] No cycles (system validates this)
- [ ] Graph has multiple entry points (difficulty 1 concepts)
- [ ] Topological sort produces a sensible learning order
- [ ] LLM usage documented in metadata
- [ ] Domain expert has reviewed the graph

---

## Example: Creating an ML Graph

### 1. Start with foundations
```
linear_algebra_basics (1) → matrix_operations (2) → eigenvalues (3)
calculus_basics (1) → partial_derivatives (2) → gradients (2)
```

### 2. Add ML paradigms
```
probability_basics (1) → supervised_learning (2)
probability_basics (1) → unsupervised_learning (2)
```

### 3. Connect to algorithms
```
supervised_learning (2) + linear_algebra_basics (1) → linear_regression (2)
gradients (2) + linear_regression (2) → gradient_descent (3)
```

### 4. Build to advanced topics
```
neural_networks (4) → cnn (5)
neural_networks (4) → rnn (5) → lstm (5) → transformers (5)
```

---

## Getting Help

- Check existing graphs for patterns
- Test with students to find missing prerequisites
- Iterate based on where students get stuck

Remember: **A good graph is never finished** - it improves with feedback.
