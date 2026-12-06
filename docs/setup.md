# Setup

## Requirements
- n8n (self-hosted or cloud). For local use: Node.js 20 or 22, then `npx n8n` and open http://localhost:5678.
- An LLM credential. The workflow uses an OpenAI chat model on the analysis step and Groq chat models on the writing steps; you can swap any of them for another chat model node.
- Google credentials for Gmail and Google Docs (OAuth).
- A Google Doc to use as the log, and a Gmail account for the approval email and draft.

## Steps
1. In n8n choose **Workflows, Import from file** and select `workflow/resona_weekly_pulse.json`.
2. Open each node that shows a credential warning and select your own credential: the LLM nodes, **Human Approval** and **Create Email Draft** (Gmail), and **Log to Pulse Doc** (Google Docs).
3. Click **Execute workflow** and open the form. Provide either a reviews CSV or a Play Store link, two official fee or pricing page links, the Google Doc URL and the approver's email.
4. Open the approval email and click Approve or Decline.
5. After approval, check the new entry in the Google Doc and the unsent draft in Gmail.

## Reviews CSV format
Columns for the review text, a date (ideally `YYYY-MM-DD`) and a rating. Column names are detected automatically (`review`, `content`, `text`, `date`, `at`, `rating`, `score`, and similar).

## Trying it without real data
`samples/TEST_ONLY_synthetic_reviews.csv` contains invented reviews for a fictional app. Use it only to check that the workflow runs end to end. Do not use it as a submission sample.

## Common problems
| Symptom | Likely cause |
|---|---|
| "Referenced node ... doesn't exist" | A Code node refers to another node by name; keep the node names unchanged or update the references |
| "No review-text column found" | The error lists your CSV's columns; rename the review column to `review` |
| Rate-limit error from the LLM | Lower the review caps in `Prep Feedback Data` or wait a minute |
| "Could not parse the Play Store response" | Google changed the endpoint; upload a CSV instead |
