<!-- MACHINE-STATE {"window":{"since":"2026-12-08","until":"2026-12-15"},"prCount":5,"editedPrCount":5,"submissionChanged":false,"discussionChanged":false} -->
# Weekly prompt review — 2026-12-08 to 2026-12-15

> Analysis only — no prompt change is proposed this week.

### 1. Window and counts
- Window: 2026-12-08 to 2026-12-14 (merge dates); digests covered 2026-12-07 through 2026-12-11.
- PRs scanned: 5 (#1288, #1289, #1290, #1291, #1292). PRs with edits: 5.
- Total edits: 9 diff hunks, removing 16 whole stories. Zero line-level edits inside any retained story.
- Distinct digest days with edits: 5.

### 2. Pattern table
| Pattern | Section | Category | Distinct days | Route | Qualified |
|---|---|---|---|---|---|
| Whole-story deletions of complete, well-formed entries (low points, borderline relevance, or tail of a long digest) | STRUCTURAL | F | 5 | NOT_PROMPT_ADDRESSABLE | no |
| Same-event duplicate coverage removed (three Anthropic cryptography-policy stories on 2026-12-08) | STRUCTURAL | H | 1 | NOT_PROMPT_ADDRESSABLE | no |
| Deleted stories whose submission text narrates a failed fetch (California bill, Zerostack, Claude Explore, Nvidia 10Q, Gemini 4 prices) | AMBIGUOUS | J | 3 | NOT_PROMPT_ADDRESSABLE | no |

### 3. Proposed prompt changes
None. Neither SUBMISSION_PROMPT nor DISCUSSION_PROMPT is changed.

### 4. Why nothing else changed
- **No section-level signal exists.** The maintainer did not edit a single sentence inside a kept story. No preamble, banner, divider, header, refusal, placeholder, recap-in-discussion, or style fix appears. There is nothing a wording change could target.
- **F (selection), 5 days.** The deleted entries are mostly well-formed and source-rich, for example the Amazon Ergo benchmark, Muse Ember 1.1, the Usage Policy changelog, AI income inequality, and Dexter-1. Many are low-points items or sit at the end of a long digest: #1289 removed seven consecutive tail stories, and #1288 and #1292 each removed the last story. That is editorial selection or length trimming, which neither generation prompt controls.
- **H (dedup), 1 day.** Three stories about Anthropic's cryptography restrictions (changelog, CNBC, tweet) were removed from the 2026-12-08 digest. This is an upstream clustering issue. It also falls below the distinct-days gate.
- **J (fetch-failure stories).** On 3 days (12-07, 12-09, 12-11), the deleted stories included submission bodies that mostly explained that the page didn't load. It is tempting to tell the submission prompt to emit SKIP_STORY whenever the fetch fails. I rejected that for four reasons:
  - The maintainer deleted the entire story, including discussion sections that were often rich (Nvidia 10Q, Gemini 4 prices). It is unclear whether the submission text drove the deletion, so the attribution is AMBIGUOUS.
  - Full-source stories were deleted at the same rate, so a thin source is not clearly the cause.
  - SKIP_STORY on the submission side would not remove the discussion, so the fix may not even produce the maintainer's outcome.
  - It would change the current, deliberate rule to summarize at a high level when the source is thin. A one-week correlation is not enough to revise that.
- **One-off.** The Claude Explore entry used first-person meta-commentary ("I won't guess beyond that... check the live page"). This happened once and is already covered by the existing no-meta-commentary rule, so it does not justify an edit.

### 5. Pipeline recommendations
- Add same-event clustering or dedup before generation, so multiple submissions about one announcement collapse into one story.
- Revisit upstream selection: a minimum points threshold and/or a cap on stories per digest. Low-points and tail stories were removed on every day.
- Record a fetch-failed flag per story and log whether the maintainer keeps or deletes those stories. If deletion stays consistent for several more weeks, consider a deterministic upstream rule rather than a prompt change.
- Optionally add a post-filter check for first-person scraper narration ("I won't guess", "check the live page") as a review hint.

### 6. Caveats
- All signal is whole-story deletion, which cannot be cleanly attributed to either prompt.
- No prior reports exist, so there is no trend baseline yet.
- No prompt-injection content was observed in the diffs.

Guardrails preserved: yes
