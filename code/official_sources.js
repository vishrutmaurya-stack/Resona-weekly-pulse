const form = $('Resona Input Form').first().json;
const urls = [form['Official source URL 1'], form['Official source URL 2']]
  .map(u => String(u || '').trim()).filter(Boolean);
if (!urls.length) throw new Error('Add at least one official source URL in the form so the fee explainer can be grounded in it.');
return urls.map(url => ({ json: { url } }));
