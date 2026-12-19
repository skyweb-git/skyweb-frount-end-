const fs = require('fs');
const path = require('path');

const HOST = 'skywebitsolutions.com';
const SITE_URL = `https://${HOST}`;
const INDEXNOW_KEY = '71854b15fdb24c504d061f36da6b6c50';
const KEY_LOCATION = `${SITE_URL}/${INDEXNOW_KEY}.txt`;
const SITEMAP_PATH = path.resolve(__dirname, '..', 'public', 'sitemap.xml');

async function main() {
  if (!fs.existsSync(SITEMAP_PATH)) {
    throw new Error(`Missing sitemap at ${SITEMAP_PATH}. Run npm run generate:seo first.`);
  }

  const xml = fs.readFileSync(SITEMAP_PATH, 'utf8');
  const urls = Array.from(xml.matchAll(/<loc>(.*?)<\/loc>/gi))
    .map((m) => m[1].trim())
    .filter((u) => u.startsWith(SITE_URL));

  if (!urls.length) {
    throw new Error('No URLs found in sitemap.xml');
  }

  const payload = {
    host: HOST,
    key: INDEXNOW_KEY,
    keyLocation: KEY_LOCATION,
    urlList: Array.from(new Set(urls)),
  };

  console.log(`[IndexNow] Submitting ${payload.urlList.length} URLs for ${HOST} (Bing/Edge, DuckDuckGo, Yahoo, Copilot, Yandex)...`);

  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  });

  const body = await res.text();
  if (res.ok || res.status === 202) {
    console.log(`[IndexNow] Success! HTTP ${res.status} — submitted ${payload.urlList.length} URLs.`);
    return;
  }

  console.error(`[IndexNow] Failed with HTTP ${res.status}: ${body || '(empty response)'}`);
  console.error(`[IndexNow] Make sure ${KEY_LOCATION} is deployed and publicly reachable over HTTPS first.`);
  process.exit(1);
}

main().catch((err) => {
  console.error('[IndexNow] Error:', err.message);
  process.exit(1);
});
