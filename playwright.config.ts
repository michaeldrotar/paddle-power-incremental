import { defineConfig } from '@playwright/test';
import { server } from './vite.config';

const baseURL = `http://${server.host}:${server.port}`;
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;

export default defineConfig({
    testDir: './tests/browser',
    timeout: 20000,
    use: {
        baseURL,
        viewport: { width: 1440, height: 1000 },
        launchOptions: { executablePath },
    },
    webServer: {
        command: 'npm run dev',
        url: baseURL,
        reuseExistingServer: false,
    },
    reporter: 'list',
});
