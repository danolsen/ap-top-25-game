# Feature / Task Name: [Clear, Action-Oriented Title]

## 1. Objective & Context
* **Goal:** [1–2 sentences describing the user or system outcome.]
* **Background / Problem:** [Why this change is needed and any relevant ticket/issue links.]
* **Success Metrics:** [How we know this solves the problem.]

## 2. Scope & Guardrails
* **In Scope:**
  * [Specific capability 1]
  * [Specific capability 2]
* **Out of Scope (Do Not Touch):**
  * [Explicitly list files, modules, or behaviors the agent must NOT modify]
* **Constraints & Dependencies:** [Tech stack, libraries, performance limits, or API contracts]

## 3. Open Questions & Blockers
> *Instruction for Agent: Do not assume answers to items marked `[BLOCKING]`. Surface these for user confirmation during Plan Mode before modifying code.*
* **[BLOCKING]** [Question about an unclear edge case, API behavior, or UX choice] — *Default assumption if unanswered: [Optional fallback]*
* **[NON-BLOCKING]** [Minor detail that can be refined later] — *Resolution: [Pending / Resolved: ...]*

## 4. Target Files & Architecture
* **Files to Create:**
  * `path/to/new_file.ext` — [Purpose]
* **Files to Modify:**
  * `path/to/existing_file.ext` — [What changes and why]
* **Data Models / API Contracts:**
  * [Input/output schemas, payloads, or database migrations]

## 5. Implementation Plan (Step-by-Step)
1. **[Step 1 Title]:** [Concrete action, edge cases to handle, and expected behavior.]
2. **[Step 2 Title]:** [Concrete action, edge cases to handle, and expected behavior.]
3. **[Step 3 Title]:** [Concrete action, edge cases to handle, and expected behavior.]

## 6. Verification & Acceptance Criteria
* **Automated Tests to Add/Update:**
  * `path/to/test_file.ext` — [Unit, integration, or E2E test cases]
* **Verification Commands:**
  * `[e.g., npm test / cargo test / pytest]` (Must pass with zero errors)
  * `[e.g., npm run lint / typecheck]`
* **Definition of Done:**
  * [ ] All `[BLOCKING]` open questions resolved
  * [ ] All acceptance criteria met
  * [ ] Existing test suite passes with no regressions
  * [ ] UI/CLI behavior verified (if applicable)
