const j = $input.first();
const hasLink = String(j.json['Play Store link (optional)'] || '').trim() !== '';
const hasFile = j.binary && Object.keys(j.binary).length > 0;
if (!hasLink && !hasFile) throw new Error('Add a reviews CSV or a Play Store link before submitting.');
return $input.all();
