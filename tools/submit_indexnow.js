#!/usr/bin/env node
/*
 * Notify IndexNow (Bing, DuckDuckGo, Yahoo, Ecosia, Yandex, ChatGPT Search) of
 * every URL in sitemap.xml (or URLs changed since a given date).
 *
 * Run AFTER deploying the key file to https://dogsizecomparison.com/<KEY>.txt:
 *   node tools/submit_indexnow.js [--since YYYY-MM-DD] [--dry]
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const HOST = "dogsizecomparison.com";
const KEY = "7b4e9c21d6f84a03b5c1e8f2a904d36e";
const KEY_URL = `https://${HOST}/${KEY}.txt`;
const ENDPOINT = "https://api.indexnow.org/indexnow";

const args = process.argv.slice(2);
const dry = args.includes("--dry");
const sinceIdx = args.indexOf("--since");
const since = sinceIdx >= 0 ? args[sinceIdx + 1] : null;

const xml = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8");
const urls = [];
for (const m of xml.matchAll(/<url><loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g)) {
  if (!since || m[2] >= since) urls.push(m[1]);
}

console.log(`IndexNow: ${urls.length} URLs${since ? ` (since ${since})` : ""}`);
if (dry || !urls.length) process.exit(0);

(async () => {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: HOST, key: KEY, keyLocation: KEY_URL, urlList: urls }),
  });
  const txt = await res.text();
  console.log(`HTTP ${res.status}${txt ? ": " + txt.slice(0, 300) : ""}`);
  if (!res.ok) process.exit(1);
})();
