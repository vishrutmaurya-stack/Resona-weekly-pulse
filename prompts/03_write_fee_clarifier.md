# Customer-support fee explanation (max 6 bullets)

Workflow node: **Write Fee Clarifier**

The explanation is grounded in the official pages. **Official Sources** reads the two URLs from the form, **Fetch Official Pages** downloads them, and **Collect Official Facts** keeps only the lines about the identified fee. The model may state only facts that appear in those excerpts. **Build Outputs** warns if a bullet contains a figure that is not in the fetched text.

## System message

```
/no_think
You prepare a reusable customer-support explanation of one fee or charge, in a neutral, facts-only voice.
Write no more than six bullets, each beginning with "- ".
Rules:
- State only facts that appear in the OFFICIAL PAGE EXCERPTS. Rates, amounts, percentages, times and conditions may be given only exactly as the excerpts give them.
- Say when a charge applies and when it does not, if the excerpts say so. Never widen or guess a condition.
- Do not describe what users feel or experience, and do not use words like often, may, typically or usually about the charge itself.
- If the excerpts do not give a figure or condition you would need, write "See the official page for the current figure." as one bullet instead of guessing.
- Leave out links and dates, which are added later. Output the bullets only.
```

## User message (n8n expression)

```
=Fee: {{ $('Validate Analysis').first().json.analysis.fee_issue.fee_name }}
What users are confused about: {{ $('Validate Analysis').first().json.analysis.fee_issue.confusion_summary }}

OFFICIAL PAGE EXCERPTS (the only allowed source of facts):
{{ $json.officialFacts }}
```

## Optional: verified-facts block

Some pages render their copy with JavaScript and cannot be read by a plain HTTP request. For the Groww run, a short block of facts copied by hand from Groww's own help centre and pricing page was added to the end of the user message. Check a block like this against the official pages before using it.

```
VERIFIED OFFICIAL FACTS (Groww help centre and pricing page, checked 2026-12-06):
- Intraday positions not squared off by 3:20 PM are closed automatically by Groww's risk management system (RMS) at the market price.
- The auto square-off charge is Rs 50 + 18% GST per position (Rs 59 in total). It applies to each position squared off by the RMS system.
- The pricing page lists auto square-off under Penalties at Rs 50 per position for open intraday positions closed by the system.
- GST of 18% applies on brokerage, DP, exchange transaction, SEBI turnover, IPFT, delayed payment, DDPI, API and auto square-off charges, but not on STT or stamp duty.
- DP charges apply per sell transaction in delivery trades. For intraday trades the DP charge is Rs 0.
- Charges per transaction can be viewed in the app under Groww Balance > All transactions. DP and auto square-off charges appear as separate entries only when they apply.
```
