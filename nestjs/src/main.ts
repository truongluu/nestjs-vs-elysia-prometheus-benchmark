import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Module, Controller, Get } from '@nestjs/common';
import { PrometheusModule } from '@willsoto/nestjs-prometheus';
import { Histogram } from 'prom-client';

const httpHistogram = new Histogram({
  name: 'http_request_duration_seconds',
  help: 'HTTP latency',
  labelNames: ['method', 'path', 'status'],
});

@Controller()
class AppController {
  @Get('/health')
  health() {
    return { ok: true };
  }
}

@Module({
  imports: [PrometheusModule.register({ path: '/metrics' })],
  controllers: [AppController],
})
class AppModule {}

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: false });
  app.use((req, res, next) => {
    const end = httpHistogram.startTimer({
      method: req.method,
      path: req.url,
    });

    res.on('finish', () => {
      end({ status: res.statusCode });
    });

    next();
  });
  await app.listen(3000);
}
bootstrap();
