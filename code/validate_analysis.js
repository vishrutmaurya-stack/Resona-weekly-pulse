const clean = t => String(t || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim();

const prep = $('Prep Feedback Data').first().json;
const text = clean($json.text);
const s = text.indexOf('{'), e = text.lastIndexOf('}');
if (s < 0) throw new Error('Review Intelligence returned no JSON: ' + text.slice(0, 200));
const a = JSON.parse(text.slice(s, e + 1));
const norm = t => String(t).toLowerCase().replace(/\s+/g, ' ').trim();
const all = norm(prep.reviews.map(r => r.text).join(' || '));
const warnings = [];
a.quotes = (a.quotes || []).filter(q => {
  const ok = all.includes(norm(q.quote));
  if (!ok) warnings.push('Dropped a quote not found verbatim in the CSV: "' + q.quote + '"');
  return ok;
});
if (a.quotes.length < 3) warnings.push('Only ' + a.quotes.length + ' verified quotes (need 3).');
if (!a.fee_issue || !a.fee_issue.fee_name) throw new Error('No fee/charge confusion found in these reviews.');
return [{ json: { analysis: a, warnings, product: prep.product, feeReviewsText: prep.feeReviewsText } }];
