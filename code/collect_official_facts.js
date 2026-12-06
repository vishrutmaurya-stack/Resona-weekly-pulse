const fee = $('Validate Analysis').first().json.analysis.fee_issue;
const srcs = $('Official Sources').all().map(i => i.json.url);
const pages = $input.all();
const warnings = [];

const decode = s => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&#8377;|&rupee;/g, '\u20b9');
const htmlToLines = html => {
  let h = String(html || '');
  // pages that render in JS keep their copy inside embedded JSON: collect its long strings too
  const extra = [];
  const nd = h.match(/<script[^>]*type="application\/json"[^>]*>([\s\S]*?)<\/script>/gi) || [];
  for (const blk of nd) {
    const body = blk.replace(/<[^>]+>/g, '');
    (body.match(/"([^"\\]{25,400})"/g) || []).forEach(s => extra.push(s.slice(1, -1)));
  }
  h = h.replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi, ' ')
       .replace(/<\/(p|div|li|tr|h[1-6]|section|br|td)>/gi, '\n').replace(/<br\s*\/?>/gi, '\n')
       .replace(/<[^>]+>/g, ' ');
  return decode(h).split('\n').concat(extra.map(decode))
    .map(l => l.replace(/\s+/g, ' ').trim()).filter(l => l.length > 12);
};

// words that describe the fee users are confused about
const stop = new Set(['the','and','for','that','with','this','from','users','user','are','not','but','fee','fees','charge','charges','when','charged']);
const kw = (fee.fee_name + ' ' + fee.confusion_summary).toLowerCase().match(/[a-z\u20b9&]{3,}/g) || [];
const keys = [...new Set(kw.filter(w => !stop.has(w)))];
const GENERIC = /(\u20b9|rs\.?\s?\d|\d\s?%|per (order|trade|position|transaction)|gst|square[- ]?off|brokerage|charge)/i;

let facts = '';
pages.forEach((p, i) => {
  const url = srcs[i];
  const body = typeof p.json.data === 'string' ? p.json.data : (typeof p.json.body === 'string' ? p.json.body : '');
  const lines = htmlToLines(body);
  if (p.json.error || lines.join(' ').length < 300) {
    warnings.push('Could not read usable text from ' + url + ' (blocked or JavaScript-only). Check the bullets by hand.');
    return;
  }
  const scored = lines.map((l, idx) => {
    const low = l.toLowerCase();
    let s = keys.reduce((a, k) => a + (low.includes(k) ? 2 : 0), 0) + (GENERIC.test(l) ? 1 : 0);
    return { l, idx, s };
  }).filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 40).sort((a, b) => a.idx - b.idx);
  let chunk = '', seen = new Set();
  for (const x of scored) { if (seen.has(x.l)) continue; seen.add(x.l); if ((chunk + x.l).length > 3500) break; chunk += x.l + '\n'; }
  if (!chunk) warnings.push('No lines about "' + fee.fee_name + '" were found on ' + url + '.');
  else facts += '--- OFFICIAL PAGE: ' + url + ' ---\n' + chunk + '\n';
});
if (!facts) facts = '(no official page text could be read)';
return [{ json: { officialFacts: facts, factWarnings: warnings } }];
