const path = require('path');
const os = require('os');
const { defineConfig } = require('@playwright/test');

const E2E_ROOT = path.join(os.tmpdir(), 'me-e2e-root');
process.env.E2E_ROOT = E2E_ROOT;

module.exports = defineConfig({
  testDir: './frontend/test/e2e',
  timeout: 30000,
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:8123',
    channel: 'chrome',
    headless: true
  },
  webServer: {
    command: 'node frontend/test/e2e/start-server.cjs',
    url: 'http://localhost:8123/api/state',
    reuseExistingServer: false,
    timeout: 30000,
    env: {
      E2E_ROOT,
      E2E_PORT: '8123'
    }
  }
});
