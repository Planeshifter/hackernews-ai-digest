<!-- MACHINE-STATE {"window":{"since":"2026-12-14","until":"2026-12-21"},"prCount":2,"editedPrCount":2,"submissionChanged":false,"discussionChanged":false} -->
# Weekly prompt review — 2026-12-14 to 2026-12-21

> Analysis only — no prompt change is proposed this week.

### Window and counts
- Window: 2026-12-10 to 2026-12-14. Digest dates covered: 2026-12-10 and 2026-12-11. Both PRs were merged on 2026-12-14.
- PRs scanned: 2 (#1291, #1292). PRs with edits: 2.
- Total edit hunks: 3. Each hunk is a whole-story deletion; there were no in-line edits.
- Distinct days: 2 by digest date, 1 by merge date.

### Pattern table
| Pattern | Section | Category | Distinct days | Route | Qualified |
|---|---|---|---|---|---|
| Whole-story deletion of well-formed, on-format entries (editorial selection) | STRUCTURAL | F | 2 | NOT_PROMPT_ADDRESSABLE | no |

The three deleted stories were:
- **PR #1292, "AI is about to bestow income inequality we've never seen before"** (Guardian opinion piece, 58 points). Both sections were clean prose. The submission section stated the thesis, explained the history, and named the limits of the argument. There were no banned tells, no headers, and no preamble. The discussion section was dominated by an off-topic crypto tangent. The likely reason for removal is taste or relevance.
- **PR #1292, "Google raises Gemini 4 prices by 25%"** (38 points, 8 comments). The article body did not load. The submission section said so honestly rather than inventing figures, and it ended with a second-person action line. The discussion section was substantive, covering cache-pricing math and the 5-minute TTL. The likely reason for removal is low score, a thin source, or overlap with other coverage. This is not a format violation.
- **PR #1291, "Dexter-1-0.8B – fastest open source computer use VLA"** (47 points, 6 comments). The submission section was detailed and appropriately caveated, flagging vendor-run numbers and the preview status. The discussion section correctly described a thin thread. The likely reason for removal is low engagement or editorial selection.

### Proposed prompt changes
None.

### Why nothing else changed
- **F (low-quality or selection deletions):** This pattern is not prompt-addressable. The deleted entries followed both prompts' output contracts. None of them contained refusals, placeholders, preamble, banners, dividers, headers, a fixed What it is / Why it matters grid, or an article recap inside a discussion section. Removing a whole story is a per-item editorial choice about what belongs in the digest. A generation prompt cannot learn this, and it should not try.
- **Possible SKIP_STORY argument for the Gemini item:** This was considered and rejected. The source was thin but not empty: the title carried a concrete claim, and the comments were rich. Telling the submission model to SKIP more aggressively on thin sources would risk dropping stories the maintainer keeps. A single instance gives no recurrence evidence.
- **Recurrence gate:** The digest dates span 2 days, but both PRs were merged on the same day, and the edits point in no consistent wording direction.
- **Signals not observed:** Prior reports were empty, so there was nothing to avoid oscillating against. No injection-like text was observed in the diffs.

### Pipeline recommendations
- Consider an upstream selection filter (for example a minimum points or comments threshold) if low-engagement stories like the 38-point and 47-point items are routinely cut. This is a selection-stage change, not a prompt change.
- Consider flagging stories whose article fetch failed so the maintainer can triage them quickly. The Gemini item's body did not load.

### Caveats
- The sample is very small: 2 PRs, 3 hunks, and a single merge day.
- All edits were whole-story deletions spanning both sections, so per-prompt attribution is not meaningful.
- The maintainer's reasons for each deletion are inferred, not stated.

Guardrails preserved: yes
