import { Elysia } from 'elysia';
import { collectDefaultMetrics, Histogram, register } from 'prom-client';

collectDefaultMetrics();

const httpHistogram = new Histogram({
  name: 'http_request_duration_seconds',
  help: 'HTTP latency',
  labelNames: ['method', 'path', 'status'],
});

const app = new Elysia()
  .onBeforeHandle(({ request }) => {
    (request as any).start = process.hrtime();
  })
  .onAfterHandle(({ request, set }) => {
    const diff = process.hrtime((request as any).start);
    const duration = diff[0] + diff[1] / 1e9;

    httpHistogram.observe(
      {
        method: request.method,
        path: new URL(request.url).pathname,
        status: set.status ?? 200,
      },
      duration
    );
  })
  .get('/health', () => ({ ok: true }))
  .get('/metrics', async () => register.metrics())
  .listen(3001);

console.log('Elysia running on :3001');
