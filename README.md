# Resona Weekly Pulse

An n8n workflow that turns raw app-store reviews into two things a team can use straight away:

1. an **internal weekly product pulse** (themes, real user quotes, a key observation, three action ideas), and
2. a **customer-support explanation of the fee or charge users misunderstand most**, derived from those same reviews.

Nothing is saved or drafted until a human approves.

## How it works

```
Form (CSV upload OR Play Store link, two official fee pages, Doc URL, approver email)
  -> Check Input -> Source Switch
       |- Play Store link given -> Fetch Play Store Reviews -> Reviews to CSV --\
       '- CSV uploaded ---------------------------------------------------------> Merge Sources
  -> Parse CSV -> Prep Feedback Data
  -> Analyse Feedback Themes   (LLM: max 5 themes, top 3, 3 quotes, 1 fee issue)
  -> Validate Analysis         (code: every quote must appear word-for-word in the reviews)
  -> Write Product Pulse       (LLM: 250 words or fewer)
  -> Write Fee Clarifier       (LLM: 6 neutral bullets or fewer, no invented figures)
  -> Build Outputs             (code: word/bullet checks, links, "Last checked", HTML email)
  -> Human Approval            (Gmail "send and wait": Approve / Decline)
  -> Approved? --yes--> Log to Pulse Doc (Google Docs append) -> Create Email Draft (Gmail draft, never sent)
              '--no---> Stopped - Not Approved (nothing written)
```

## Where approval happens

The **Human Approval** node (Gmail, "Send and wait for response") emails the approver the full pulse and fee explainer, plus any validation warnings, with Approve and Decline buttons. The run pauses there. Only the Approve branch reaches the Google Doc and the Gmail draft. Nothing is ever sent automatically.

This is an approval-gated action flow built from n8n's own Gmail and Google Docs nodes. It does not use an MCP server.

## Fee issue identified from the reviews

_Fill this in after your run: the fee or charge, how many reviews mention it, and one line on what users misunderstand._

## Run it

See [docs/setup.md](docs/setup.md). In short: import `workflow/resona_weekly_pulse.json` into n8n, attach your own credentials (LLM provider, Gmail, Google Docs), then execute the workflow and fill in the form.

## Repository layout

| Path | What is in it |
|---|---|
| `workflow/` | The n8n workflow export (credentials and instance IDs removed) |
| `prompts/` | The three LLM prompts, one file each |
| `code/` | The JavaScript from each n8n Code node, readable outside n8n |
| `docs/` | Setup, architecture and design notes |
| `samples/` | A clearly labelled synthetic test CSV and a layout preview of the email |
| `deliverables/` | Checklist of the assignment outputs; add your real run outputs here |

## Design choices

- **Fixed steps instead of one autonomous agent.** Three separate LLM calls keep each output controlled and easy to debug.
- **Quotes are checked in code.** Any quote the model returns that is not an exact substring of a review is dropped and flagged in the approval email.
- **The fee explainer does not invent numbers.** It may only describe the fee in general terms and point to the official page for figures. Check each bullet against your two official links before approving.
- **Inputs are limited in code.** Review count and review length are capped in `Prep Feedback Data` to control cost and rate limits.

## Limitations

- Theme counts can vary between runs because LLM clustering is not deterministic.
- The Play Store fetch uses an unofficial endpoint that Google can change. A CSV upload always works as a fallback.
- Official fee facts are not retrieved automatically; the two official links you supply are printed on the explainer for a human to verify.
