
const form = $('Resona Input Form').first().json;
const raw = String(form['Play Store link (optional)'] || '').trim();
const appId = (raw.match(/[?&]id=([\w.]+)/) || [null, raw])[1];
if (!/^\w+(\.\w+)+$/.test(appId)) throw new Error('Could not find an app ID in: ' + raw + ' (expected a link containing id=com.example.app)');
const country = (form['Country code (optional)'] || 'in').trim().toLowerCase();
const weeks = Number(form['Weeks of reviews']) || 12;
const cutoff = Date.now() - weeks * 7 * 86400000;
const MAX = 2000, PAGE = 200;
const url = 'https://play.google.com/_/PlayStoreUi/data/batchexecute?rpcids=UsvDTd&source-path=%2Fstore%2Fapps%2Fdetails&f.sid=-697906427155521722&bl=boq_playuiserver_20190903.08_p0&hl=en&gl=' + country + '&authuser&soc-app=121&soc-platform=1&soc-device=1&_reqid=1065213';
const out = [];
let token = null, done = false;
while (!done && out.length < MAX) {
  const inner = JSON.stringify([null, null, [2, 2, [PAGE, null, token], null, []], [appId, 7]]);
  const freq = JSON.stringify([[['UsvDTd', inner, null, 'generic']]]);
  const body = await this.helpers.httpRequest({
    method: 'POST', url,
    headers: { 'content-type': 'application/x-www-form-urlencoded;charset=UTF-8', 'user-agent': 'Mozilla/5.0' },
    body: 'f.req=' + encodeURIComponent(freq) + '&', json: false,
  });
  let data;
  try { data = JSON.parse(JSON.parse(String(body).substring(5))[0][2]); }
  catch (e) { throw new Error('Could not parse the Play Store response. Google may have changed the endpoint; use the Colab script from the README instead. ' + String(body).slice(0, 150)); }
  const page = (data && data[0]) || [];
  if (!page.length) break;
  for (const r of page) {
    const d = new Date(r[5][0] * 1000);
    if (d.getTime() < cutoff) { done = true; break; }
    out.push({ date: d.toISOString().slice(0, 10), rating: r[2], review: r[4] || '' });
  }
  token = data[1] && data[1][1];
  if (!token) break;
}
if (!out.length) throw new Error('No reviews returned for ' + appId + ' (country ' + country + ') in the last ' + weeks + ' weeks.');
return out.map(r => ({ json: r }));
