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
  -> Official Sources -> Fetch Official Pages -> Collect Official Facts
                               (code: read the two official pages, keep the lines about the fee)
  -> Write Fee Clarifier       (LLM: 6 neutral bullets or fewer, facts only from those pages)
  -> Build Outputs             (code: word/bullet checks, links, "Last checked", HTML email)
  -> Human Approval            (Gmail "send and wait": Approve / Decline)
  -> Approved? --yes--> Log to Pulse Doc (Google Docs append) -> Create Email Draft (Gmail draft, never sent)
              '--no---> Stopped - Not Approved (nothing written)
```

## Where approval happens

The **Human Approval** node (Gmail, "Send and wait for response") emails the approver the full pulse and fee explainer, plus any validation warnings, with Approve and Decline buttons. The run pauses there. Only the Approve branch reaches the Google Doc and the Gmail draft. Nothing is ever sent automatically.

This is an approval-gated action flow built from n8n's own Gmail and Google Docs nodes. It does not use an MCP server.

## Fee issue identified from the reviews

**Product:** Groww (Play Store reviews, last 12 weeks).

**Fee issue:** brokerage on intraday and F&O trades, and the exit-side charges that come with it (DP charges, auto square-off and GST). Users call these "hidden" or "very high" and say they are not clearly shown at the point of trade, for example "Too many hidden and high charges now." and "app is very good.. but brockrage charge is very very High".

**What the support snippet says:** brokerage is charged per executed order; DP charges apply to sell transactions in delivery trades, while intraday trades typically incur none; auto square-off charges apply when the risk management system closes open intraday positions that were not squared off by the cut-off time; GST applies to these charges but not to STT or stamp duty; and each charge appears as a separate entry in the app's transaction history.

**Sources used for the explanation:** [groww.in/pricing](https://groww.in/pricing) and Groww's [auto square-off help page](https://groww.in/help/stocks,-f&o-&-ipo/sx-margin/what-are-intraday-square-off-charges-1).

The outputs of this run are in [deliverables/](deliverables/): the pulse, the fee explainer, the Doc entry, the email draft text and the source list.

## Run it

See [docs/setup.md](docs/setup.md). In short: import `workflow/resona_weekly_pulse.json` into n8n, attach your own credentials (LLM provider, Gmail, Google Docs), then execute the workflow and fill in the form.

## Repository layout

| Path | What is in it |
|---|---|
| `workflow/` | The n8n workflow export (credentials and instance IDs removed) and the custom CSS used for the input form |
| `prompts/` | The three LLM prompts, one file each |
| `code/` | The JavaScript from each n8n Code node, readable outside n8n |
| `docs/` | Setup, architecture and design notes |
| `samples/` | A clearly labelled synthetic test CSV and a layout preview of the email |
| `deliverables/` | Outputs of the Groww run: pulse, fee explainer, Doc entry, email draft text, sources, and a checklist |

## Design choices

- **Fixed steps instead of one autonomous agent.** Three separate LLM calls keep each output controlled and easy to debug.
- **Quotes are checked in code.** Any quote the model returns that is not an exact substring of a review is dropped and flagged in the approval email.
- **The fee explainer is grounded in the official pages.** The workflow downloads the two official links from the form and keeps only the lines about the identified fee. The model may state only facts from those lines, and `Build Outputs` warns in the approval email if a bullet contains a figure that is not in the fetched text. A page that cannot be read (for example one that needs JavaScript) also produces a warning. Check each bullet against your two official links before approving.
- **Quotes support the fee issue.** The model finds the fee first, and at least two of the three quotes must be about it.
- **Inputs are limited in code.** Review count and review length are capped in `Prep Feedback Data` to control cost and rate limits.

## Limitations

- Theme counts can vary between runs because LLM clustering is not deterministic.
- The Play Store fetch uses an unofficial endpoint that Google can change. A CSV upload always works as a fallback.
- The two official pages are read with a plain HTTP request. Pages that render their text with JavaScript may come back empty; the approval email then shows a warning and the bullets need a manual check.
- The Groww run used a short, hand-checked block of official facts added to the fee prompt (see `prompts/03_write_fee_clarifier.md`) because it is more reliable than fetching.
- The reviews CSV in `samples/` is synthetic and for testing only. The real Groww export is not committed; add a trimmed sample (no usernames) if you want one in the repo.
