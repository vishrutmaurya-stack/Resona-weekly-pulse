const rows = $input.all().map(i => i.json);
const form = $('Resona Input Form').first().json;
if (!rows.length) throw new Error('CSV is empty');
const keys = Object.keys(rows[0]);
const lower = k => k.toLowerCase().trim();

// 1. pick columns: exact names first, then fuzzy matches that avoid id/version/user columns
const exact = (names) => keys.find(k => names.includes(lower(k)));
const fuzzy = (re, bad) => keys.find(k => re.test(lower(k)) && !bad.test(lower(k)));
const tCol = exact(['review', 'content', 'review_text', 'reviewtext', 'text', 'body', 'comment'])
          || fuzzy(/review|content|text|body|comment/, /id$|version|user|name|date|time|count|url|reply|reply/);
const dCol = exact(['date', 'at', 'timestamp', 'review_date', 'reviewdate', 'created', 'posted'])
          || fuzzy(/date|time|posted/, /version|reply/);
const rCol = exact(['rating', 'score', 'stars', 'star_rating']) || fuzzy(/rating|score|stars/, /count|reply/);
if (!tCol) throw new Error('No review-text column found. Columns: ' + keys.join(', '));

// 2. parse rows (numbers are epoch seconds/ms; blank ratings stay null)
const toDate = v => {
  if (v === '' || v == null) return null;
  if (typeof v === 'number' || /^\d{9,13}$/.test(String(v))) { const n = Number(v); return new Date(n < 1e12 ? n * 1000 : n); }
  return new Date(v);
};
let reviews = rows.map(r => ({
  text: String(r[tCol] || '').replace(/\s+/g, ' ').trim(),
  date: dCol ? toDate(r[dCol]) : null,
  rating: rCol && String(r[rCol]).trim() !== '' && Number.isFinite(Number(r[rCol])) ? Number(r[rCol]) : null,
})).filter(r => r.text.length > 15);

// 3. keep the last 12 weeks when there are enough dated rows, newest first
const cutoff = Date.now() - 12 * 7 * 86400000;
const valid = d => d && !isNaN(d);
const recent = reviews.filter(r => valid(r.date) && r.date.getTime() >= cutoff);
let windowNote = 'All rows used (no usable date column or fewer than 50 recent rows)';
if (recent.length >= 50) { reviews = recent; windowNote = 'Reviews from the last 12 weeks'; }
reviews.sort((a, b) => (valid(b.date) ? b.date.getTime() : 0) - (valid(a.date) ? a.date.getTime() : 0));
reviews = reviews.map((r, i) => ({ id: i + 1, text: r.text.slice(0, 1000), rating: r.rating }));

// 4. general sample (newest 120) + fee-related reviews picked from ALL rows, so none are lost to the cap
const FEE_RE = /\b(fees?|charges?|charged|deduct\w*|exit load|brokerage|commission|spread|markup|penalt\w*|gst|taxe?s?|amc|hidden|(exchange|conversion|interest) rates?|conversion|cost\w*)\b/i;
const sample = reviews.slice(0, 750);
const feeSample = reviews.filter(r => FEE_RE.test(r.text)).slice(0, 100);
const fmt = r => `[${r.id}] (${r.rating ?? 'n/a'} stars) ${r.text}`;
const reviewsText = sample.map(fmt).join('\n');
const feeReviewsText = feeSample.map(fmt).join('\n') || '(no fee-related reviews found)';

// reviews used later to verify quotes = everything the models were shown
const shown = new Map(); [...sample, ...feeSample].forEach(r => shown.set(r.id, r));
const shownReviews = [...shown.values()];
const rated = shownReviews.filter(r => Number.isFinite(r.rating));
const avg = rated.length ? (rated.reduce((a, r) => a + r.rating, 0) / rated.length).toFixed(2) : null;

return [{ json: { product: form['Product name'], reviewCount: shownReviews.length, totalRows: rows.length, avgRating: avg, windowNote,
  reviews: shownReviews, reviewsText, feeReviewsText,
  url1: form['Official source URL 1'] || '', url2: form['Official source URL 2'] || '' } }];
