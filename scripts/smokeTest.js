#!/usr/bin/env node

const baseUrl = (process.argv[2] || process.env.API_BASE_URL || '').replace(/\/$/, '');

if (!baseUrl) {
  console.error('Usage: node scripts/smokeTest.js https://your-api.onrender.com');
  console.error('Or set API_BASE_URL before running npm run smoke:test.');
  process.exit(2);
}

const checks = [
  {
    name: 'Health endpoint and database connection',
    path: '/api/health',
    validate: (body) => body.success === true && body.data?.database === 'connected',
  },
  {
    name: 'Public product listing',
    path: '/api/products',
    validate: (body) => body.success === true && Array.isArray(body.data?.products),
  },
];

(async () => {
  let failures = 0;
  for (const check of checks) {
    try {
      const response = await fetch(`${baseUrl}${check.path}`, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(15000),
      });
      const body = await response.json();
      if (!response.ok || !check.validate(body)) {
        failures += 1;
        console.error(`FAIL ${check.name}: HTTP ${response.status}; ${body.message || 'unexpected response shape'}`);
      } else {
        console.log(`PASS ${check.name}: HTTP ${response.status}`);
      }
    } catch (error) {
      failures += 1;
      console.error(`FAIL ${check.name}: ${error.message}`);
    }
  }

  if (failures) {
    console.error(`${failures} smoke check(s) failed.`);
    process.exitCode = 1;
  } else {
    console.log('All deployment smoke checks passed.');
  }
})();
