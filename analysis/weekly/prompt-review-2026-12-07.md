<!-- MACHINE-STATE {"window":{"since":"2026-11-30","until":"2026-12-07"},"prCount":3,"editedPrCount":2,"submissionChanged":false,"discussionChanged":false} -->
# Weekly prompt review — 2026-11-30 to 2026-12-07

> Analysis only — no prompt change is proposed this week.

### Window and counts
- Window: 2026-11-30 to 2026-12-06
- Merged digest PRs scanned: 2 (#1284, #1285)
- PRs with maintainer edits: 2
- Total edit hunks: 3, all whole-story deletions. #1285 removed two stories; #1284 removed one.
- Distinct days: both PRs merged on 2026-12-06 and cover digests dated 2026-12-03 and 2026-12-04, so there are 2 digest days but only 1 editing day.

### Pattern table
| Pattern | Section | Category | Distinct days | Route | Qualified |
|---|---|---|---|---|---|
| Whole-story deletion of well-formed entries (OpenAI revenue/sell-off; Show HN WebGPU tools; Show HN agent privacy build log) | STRUCTURAL | F | 2 digest days (1 merge day) | NOT_PROMPT_ADDRESSABLE | No |

### Proposed prompt changes
None.

### Why nothing else changed
- **Whole-story deletions (F, editorial selection).** None of the three deleted entries was a refusal, error placeholder, preamble or banner. Each had a well-formed SUBMISSION section and DISCUSSION section that broadly followed both prompts: bolded lede, no headers, no grid, and discussion focused on comments.
  - The deletions look like taste or selection calls by the maintainer: a finance/markets story, a 35-point Show HN in a genre that commenters themselves called overdone, and a 33-point profane-titled personal build log.
  - No prompt wording can infer which well-written stories the maintainer will cut. This is a selection problem, not a generation problem.
- **No in-section edits.** Neither prompt's output was rewritten, trimmed or corrected anywhere in the window. There is therefore zero section-attributable signal for SUBMISSION or DISCUSSION.
- **Recurrence gate.** Even if this were addressable, all edits landed on a single merge day. The anti-overfit gate treats that as low confidence.
- **Possible minor tells inside deleted text (not acted on).** The deleted privacy entry contained first-person source meta-commentary ("The article text I have doesn't show..."). The deleted OpenAI entry contained a speculative correction ("presumably a typo for trillion").
  - The maintainer deleted these stories whole rather than editing those lines, so there is no evidence the lines themselves drove the edit.
  - The first-person meta-commentary is already covered by the existing no-meta-commentary rule.

### Pipeline recommendations
- Consider an upstream selection signal for low-engagement Show HN posts. Both deleted Show HNs had about 35 points or fewer, while retained neighbors scored far higher. One week is too little to set a threshold, so log it and revisit.
- Optionally extend the deterministic post-filter to flag, not delete, first-person source-access phrases in submission output, such as "the article text I have" or "the truncated text". These are already forbidden as meta-commentary.

### Caveats
- Very small sample: 2 PRs, 3 hunks, 1 editing day.
- Deletion rationale is inferred from content; the maintainer gave no reasons.
- No injection-like content was found in the diffs.

Guardrails preserved: yes
