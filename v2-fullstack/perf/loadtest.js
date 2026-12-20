// autocannon load-test profiles for markdown-explorer v2-fullstack backend.
// Usage: node perf/loadtest.js [profile] [url]
//   profiles: tree | file | raw | state | mixed (default)
//   url defaults to http://localhost:8088
'use strict';
const autocannon = require('autocannon');

const base = process.argv[3] || process.env.URL || 'http://localhost:8088';
const profile = process.argv[2] || 'mixed';

// Single-target profiles: plain { url } config.
const single = (path) => ({ url: base + path, connections: 100, duration: 10 });

// Mixed profile: weighted requests array (no top-level url when using requests).
const mixed = {
  url: base,
  connections: 100,
  duration: 10,
  requests: [
    { method: 'GET', url: '/api/tree?path=', weight: 30 },
    { method: 'GET', url: '/api/file?path=README.md', weight: 40 },
    { method: 'GET', url: '/api/state', weight: 15 },
    { method: 'GET', url: '/api/raw?path=README.md', weight: 15 },
  ],
};

const profiles = {
  tree: single('/api/tree?path='),
  file: single('/api/file?path=README.md'),
  raw: single('/api/raw?path=README.md'),
  state: single('/api/state'),
  mixed,
};

const cfg = profiles[profile] || profiles.mixed;

console.log('autocannon profile=' + profile + ' url=' + (cfg.url || base));

autocannon(cfg, (err, res) => {
  if (err) {
    console.error('autocannon error:', err.message || err);
    process.exit(1);
  }
  if (!res || !res.requests) {
    console.error('no results returned');
    process.exit(1);
  }
  const secs = (res.duration || 10) / 1000;
  const lat = res.latency || {};
  console.log('\n=== results ===');
  console.log('throughput (req/s):', ((res.throughput && res.throughput.mean) || 0).toFixed(1));
  console.log('latency avg (ms):', (lat.mean ?? 0).toFixed(2));
  console.log('latency p50 (ms):', (lat.p50 ?? 0).toFixed(2));
  console.log('latency p95 (ms):', (lat.p95 ?? 0).toFixed(2));
  console.log('latency p99 (ms):', (lat.p99 ?? 0).toFixed(2));
  console.log('errors:', (res.errors || 0) + ' non2xx=' + (res.non2xx || 0) + ' timeouts=' + (res.timeouts || 0));
  console.log('status codes:', JSON.stringify(res.statusCodeStats || {}));
  console.log('\nper-status latency:');
  const sc = res.statusCodeStats || {};
  for (const code in sc) {
    const c = sc[code] || {};
    console.log(
      '  ' + String(code).padEnd(6) +
      ' count=' + (c.count || 0) +
      ' avg=' + ((c.latency && c.latency.mean) || 0).toFixed(1) + 'ms'
    );
  }
});