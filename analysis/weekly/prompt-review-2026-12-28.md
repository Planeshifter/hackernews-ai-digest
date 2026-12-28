<!-- MACHINE-STATE {"window":{"since":"2026-12-21","until":"2026-12-28"},"prCount":12,"editedPrCount":10,"submissionChanged":false,"discussionChanged":false} -->
# Weekly prompt review — 2026-12-21 to 2026-12-28

> Analysis only — no prompt change is proposed this week.

### 1. Window and counts
- Window: digests dated 2026-12-13 through 2026-12-23, in PRs merged 2026-12-21 through 2026-12-25.
- PRs scanned: 10. PRs with edits: 10.
- Diff hunks: 17. Whole stories deleted: 25.
- Distinct digest days: 10.
- Edit type: every edit was a whole-story deletion (title line, metadata line, submission section, and discussion section removed together).
- In-place edits: none. No sentence-level rewrite, header removal, preamble strip, or recap cut appears anywhere this week.

### 2. Pattern table
| Pattern | Section | Category | Distinct days | Route | Qualified |
|---|---|---|---|---|---|
| Whole-story deletions of complete, guardrail-compliant stories (often at the tail of the digest) | STRUCTURAL | F | 10 | NOT_PROMPT_ADDRESSABLE | no |
| First-person source-access meta-commentary in the submission section of some deleted stories (see examples below) | SUBMISSION | J | 4 | ALREADY_FORBIDDEN | no |

Examples of the first-person meta-commentary:
- "The only thing I can see is the headline"
- "The text I was given cuts off"
- "The article body didn't load"
- "I won't guess"

### 3. Proposed prompt changes
None.

### 4. Why nothing else changed
**Selection deletions (F), 25 stories across all 10 PRs.**
- The deleted stories are mostly well-structured and guardrail-compliant:
  - they have no headers, banners, or preamble;
  - their discussion sections summarize comments rather than recap the article.
- Examples: ML News Show HN and Alibaba B300s (#1302); LePallas (#1301); LoomNano and ArchEval (#1299); DeskDive, Anthropic scaling agents, the Russia recruitment report, and Claude widgets (#1297); seven stories on 12-23 (#1307); four on 12-22 (#1306).
- Many hunks remove the final stories of a file (#1302, #1300, #1297, #1296, #1294, #1306). That suggests length trimming or per-item editorial taste.
- Neither prompt can infer either of those. This is selection, not wording.

**First-person source-limitation commentary (J), 4 days, 4 PRs.**
- Where it appeared:
  - #1294 (12-13, physics benchmark): "The text I received cuts off".
  - #1300 (12-17, Sergey Brin FT piece): "The only thing I can see is the headline... I won't guess at them. Read the archive link".
  - #1302 (12-19, Alibaba): "The text I was given cuts off before the author draws a conclusion".
  - #1307 (12-23, three stories): "The article body didn't load" (Perplexity), "I won't guess" (Anthropic PDF), and "which I can't verify from the page text alone" (UK judiciary).
- This clears the distinct-days count, but it fails the gate for two reasons:
  - **Already forbidden.** The submission prompt already bans meta-commentary, and its thin-source section already says to summarize only what is supported and to use SKIP_STORY otherwise. Adding another "really, don't" line would be bloat.
  - **Unclear motive.** The maintainer deleted whole stories rather than cutting these sentences. Most deleted stories (about 19 of 25) contain no such text, so this is not clearly why they were removed.
- Routed to the pipeline instead.

**Discussion prompt.** There is no discussion-only edit this week, so nothing can justify a change there.

**Injection check.** No instruction-like text aimed at this analyst was found in the diffs. The unrefuse story discusses refusal circumvention, but only as article content.

### 5. Pipeline recommendations
- Extend the deterministic post-filter to flag or drop submission sections containing first-person source-access phrases. Examples: "I was given", "I received", "I can see", "didn't load", "couldn't be extracted", "I won't guess", "Read the archive link". Route flagged items to SKIP_STORY or to maintainer review.
- Consider an upstream per-digest story cap or a score/relevance threshold. Repeated tail-of-file deletions suggest the digests run longer than the maintainer wants.
- Consider treating paywalled or empty-extraction sources (FT, PDFs, JS pages) as candidates for automatic exclusion before generation.

### 6. Caveats
- All signal is whole-story deletions, so the reason for each deletion is inferred, not observed.
- In PR #1297, the hunk removing the widgets story appears to leave an orphaned bullet ("Skepticism about longevity") from that story's discussion. The maintainer may want to check digest_2026-12-15.md.
- There are no prior reports to compare against.

Guardrails preserved: yes
