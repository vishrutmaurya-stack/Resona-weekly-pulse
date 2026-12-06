# Architecture notes

## Stages
1. **Ingest:** a single form. A CSV upload or a Play Store link feeds one `Merge Sources` node so every later node reads the same shape of data.
2. **Prepare:** `Prep Feedback Data` detects columns, parses dates and ratings, keeps the recent window, sorts newest first, takes a sample for the model, and separately collects fee-related reviews from all rows so none are lost to the sample cap.
3. **Analyse:** one LLM call returns JSON (themes, top three, three quotes, one fee issue).
4. **Validate:** `Validate Analysis` rejects any quote that is not verbatim in the reviews.
5. **Write:** a pulse (250 words or fewer) and a fee clarifier (6 bullets or fewer).
6. **Assemble:** `Build Outputs` enforces limits, adds the two source links and the "Last checked" date, builds the doc entry, the plain-text body and the HTML email.
7. **Approve and act:** human approval, then a Doc append and a Gmail draft.

## What is done by the model and what by code
| Model | Code |
|---|---|
| Clustering, picking quotes, naming the fee issue | Column detection, date window, sampling |
| Writing the pulse and the fee bullets | Verbatim quote check, word and bullet limits |
| | Links, date, HTML, the approval gate routing |

Exact checks are in code because language models count words and copy text unreliably.

## Output formats
- **Doc entry:** JSON with `date`, `top_themes`, `weekly_pulse`, `identified_fee_issue`, `explanation_bullets`, `source_links`.
- **Email:** subject `Weekly Product Pulse + Customer Clarification - <date>`, an HTML body with colour-coded sections, saved as a draft.
