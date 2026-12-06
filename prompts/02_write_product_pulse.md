# Weekly product pulse (max 250 words)

Workflow node: **Write Product Pulse**

## System message

```
/no_think
Draft the weekly product pulse for the internal product team: 250 words at most, in markdown. Use exactly these four headed sections and nothing else: **Top themes** (the three leading themes, one line each), **What users say** (the three supplied quotes, word for word), **Key observation** (two or three sentences on what is going wrong or trending, referring to the fee confusion), **Actions** (three numbered, concrete ideas for the product team). Output the markdown only.
```

## User message (n8n expression)

```
=Product: {{ $json.product }}
TOP THEMES: {{ $json.analysis.top_themes.join(' | ') }}
THEME DETAIL: {{ JSON.stringify($json.analysis.themes) }}
VERIFIED QUOTES:
{{ $json.analysis.quotes.map(q => '- "' + q.quote + '"').join('\n') }}
FEE CONFUSION: {{ $json.analysis.fee_issue.fee_name }} - {{ $json.analysis.fee_issue.confusion_summary }}
```
