import { defineConfig } from 'vite';

const port = Number(process.env.PADDLE_PORT ?? 5171);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PADDLE_PORT must be an integer from 1 to 65535.');
}

export const server = { host: '127.0.0.1', port, strictPort: true };

export default defineConfig({ server, preview: server });
