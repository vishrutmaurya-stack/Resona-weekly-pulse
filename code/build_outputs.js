const clean = t => String(t || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim();

const f = $('Validate Analysis').first().json;
const prep = $('Prep Feedback Data').first().json;
const form = $('Resona Input Form').first().json;
const a = f.analysis;
const pulse = clean($('Write Product Pulse').first().json.text);
const raw = clean($('Write Fee Clarifier').first().json.text);
let bullets = raw.split('\n').map(l => l.trim()).filter(l => /^([-*•]|\d+[.)])\s+/.test(l)).map(l => l.replace(/^([-*•]|\d+[.)])\s+/, ''));
const cf = $('Collect Official Facts').first().json;
const warnings = [...f.warnings, ...(cf.factWarnings || [])];
if (bullets.length > 6) { warnings.push('More than 6 bullets; trimmed to 6.'); bullets = bullets.slice(0, 6); }
if (!bullets.length) warnings.push('No bullets parsed from the Fee Explainer output.');
{ const sq = s => String(s).replace(/\s+/g, '').toLowerCase(); const facts = sq(cf.officialFacts || '');
  bullets.forEach(b => (b.match(/₹\s?\d[\d,.]*|\d+(\.\d+)?\s?%/g) || []).forEach(t => {
    if (!facts.includes(sq(t))) warnings.push('Figure "' + t + '" in a fee bullet was not found in the official page text - verify before approving.'); })); }
const words = pulse.replace(/[*#]/g, '').trim().split(/\s+/).length;
if (words > 250) warnings.push('Pulse is ' + words + ' words (limit 250). Edit before use.');
const links = [form['Official source URL 1'], form['Official source URL 2']].filter(Boolean);
const date = new Date().toISOString().slice(0, 10);
const entry = { date, top_themes: a.top_themes, weekly_pulse: pulse,
  identified_fee_issue: a.fee_issue.fee_name + ' - ' + a.fee_issue.confusion_summary,
  explanation_bullets: bullets, source_links: links };
const explainer = bullets.map(x => '- ' + x).join('\n') + '\n\nSources:\n' + links.map(l => '- ' + l).join('\n') + '\n\nLast checked: ' + date;
const emailSubject = 'Weekly Product Pulse + Customer Clarification - ' + date;
const emailBody = 'WEEKLY PRODUCT PULSE\n\n' + pulse + '\n\n---\nSUPPORT SNIPPET: ' + a.fee_issue.fee_name + '\n\n' + explainer;
const docText = '\n\n===== ' + date + ' =====\n' + JSON.stringify(entry, null, 2) + '\n';
const approvalMessage = 'Please check the bullets against the two official links before approving.\n'
  + (warnings.length ? '\nWARNINGS:\n- ' + warnings.join('\n- ') + '\n' : '') + '\nSubject: ' + emailSubject + '\n\n' + emailBody
  + '\n\nOn approval: the entry is appended to the Google Doc and an email DRAFT is created. Nothing is sent.';
// ---------- HTML email: colour-coded cards, inline styles only ----------
const escH = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inl = t => escH(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
const STY = {
  themes:      { c: '#2563eb', bg: '#eff6ff' },
  quotes:      { c: '#7c3aed', bg: '#f5f3ff' },
  observation: { c: '#d97706', bg: '#fffbeb' },
  actions:     { c: '#059669', bg: '#ecfdf5' },
  other:       { c: '#475569', bg: '#f8fafc' },
};
const kindOf = h => /theme/i.test(h) ? 'themes' : /say|quote|voice/i.test(h) ? 'quotes'
  : /observ|insight|trend/i.test(h) ? 'observation' : /action|next/i.test(h) ? 'actions' : 'other';
const strip = l => l.replace(/^([-*•]|\d+[.)])\s+/, '');
const secs = []; let cur = { h: '', lines: [] };
for (const raw of pulse.split('\n')) {
  const l = raw.trim();
  const m = l.match(/^\*\*(.+?)\*\*:?$/) || l.match(/^#{1,4}\s+(.+)$/);
  if (m) { if (cur.h || cur.lines.length) secs.push(cur); cur = { h: m[1].replace(/\*+/g, '').trim(), lines: [] }; }
  else if (l) cur.lines.push(l);
}
if (cur.h || cur.lines.length) secs.push(cur);

const card = (c, bg, title, inner) => `<tr><td style="padding:0 0 14px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${bg};border-left:4px solid ${c};border-radius:6px;"><tr><td style="padding:14px 18px;"><div style="font-size:11px;font-weight:bold;letter-spacing:.08em;text-transform:uppercase;color:${c};margin-bottom:8px;">${escH(title)}</div>${inner}</td></tr></table></td></tr>`;
const body = (kind, lines) => {
  if (kind === 'themes') return lines.map(l => `<div style="margin:6px 0;color:#1e293b;"><span style="display:inline-block;width:8px;height:8px;border-radius:4px;background:#2563eb;margin-right:10px;"></span>${inl(strip(l))}</div>`).join('');
  if (kind === 'quotes') return lines.map(l => `<div style="margin:8px 0;padding-left:12px;border-left:2px solid #c4b5fd;color:#334155;font-style:italic;">&ldquo;${inl(strip(l).replace(/^["“]|["”]$/g, ''))}&rdquo;</div>`).join('');
  if (kind === 'actions') return '<table role="presentation" cellpadding="0" cellspacing="0" width="100%">' + lines.map((l, i) => `<tr><td valign="top" style="width:32px;padding:5px 0;"><div style="width:22px;height:22px;line-height:22px;border-radius:11px;background:#059669;color:#ffffff;text-align:center;font-size:12px;font-weight:bold;">${i + 1}</div></td><td style="padding:5px 0;color:#1e293b;">${inl(strip(l))}</td></tr>`).join('') + '</table>';
  return lines.map(l => `<p style="margin:6px 0;color:#1e293b;">${inl(strip(l))}</p>`).join('');
};
const pulseCards = secs.map(s => { const k = kindOf(s.h); return card(STY[k].c, STY[k].bg, s.h || 'Weekly pulse', body(k, s.lines)); }).join('');

const feeInner = '<table role="presentation" cellpadding="0" cellspacing="0" width="100%">'
  + bullets.map(b => `<tr><td valign="top" style="width:22px;padding:4px 0;color:#e11d48;font-weight:bold;">&#10003;</td><td style="padding:4px 0;color:#1e293b;">${escH(b)}</td></tr>`).join('') + '</table>'
  + '<div style="margin-top:12px;font-size:12px;font-weight:bold;color:#64748b;text-transform:uppercase;letter-spacing:.06em;">Official sources</div>'
  + links.map(u => `<div style="margin:4px 0;"><a href="${escH(u)}" style="color:#1d4ed8;word-break:break-all;">${escH(u)}</a></div>`).join('')
  + `<div style="margin-top:10px;font-size:12px;color:#64748b;">Last checked: ${escH(date)}</div>`;
const feeCard = card('#e11d48', '#fff1f2', 'Support snippet · ' + a.fee_issue.fee_name, feeInner);

const emailHtml = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="640" cellpadding="0" cellspacing="0" style="max-width:640px;width:100%;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.55;">
<tr><td style="background:#0f172a;border-radius:10px 10px 0 0;padding:22px 26px;">
<div style="font-size:11px;font-weight:bold;letter-spacing:.1em;text-transform:uppercase;color:#93c5fd;">Voice of Customer &middot; Weekly Pulse</div>
<div style="font-size:22px;font-weight:bold;color:#ffffff;margin-top:4px;">${escH(f.product || 'Product')}</div>
<div style="font-size:12px;color:#94a3b8;margin-top:4px;">${escH(date)} &nbsp;&middot;&nbsp; Fee in focus: <span style="color:#fda4af;font-weight:bold;">${escH(a.fee_issue.fee_name)}</span></div>
<div style="font-size:12px;color:#94a3b8;margin-top:6px;">${prep.reviewCount} reviews analysed &nbsp;&middot;&nbsp; avg rating ${prep.avgRating ?? 'n/a'} &nbsp;&middot;&nbsp; ${escH(prep.windowNote)}</div>
</td></tr>
<tr><td style="background:#ffffff;border-radius:0 0 10px 10px;padding:22px 26px 10px 26px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${pulseCards}
${feeCard}
</table>
<div style="text-align:center;font-size:11px;color:#94a3b8;padding:6px 0 14px;">Draft created by the weekly pulse workflow &middot; review before sending</div>
</td></tr></table></td></tr></table>`;
const approvalHtml = (warnings.length ? '<div style="background:#fef3c7;border:1px solid #f59e0b;border-radius:6px;padding:12px 16px;margin:0 0 14px;font-family:Arial,sans-serif;font-size:13px;color:#78350f;"><strong>Check before approving:</strong><br>' + warnings.map(escH).join('<br>') + '<br>Compare the support bullets with your two official links.</div>' : '<div style="font-family:Arial,sans-serif;font-size:13px;color:#475569;margin:0 0 14px;">Compare the support bullets with your two official links before approving.</div>') + emailHtml;
return [{ json: { entry, emailSubject, emailBody, emailHtml, approvalHtml, docText, approvalMessage, warnings, approver: form['Approver email'] } }];
