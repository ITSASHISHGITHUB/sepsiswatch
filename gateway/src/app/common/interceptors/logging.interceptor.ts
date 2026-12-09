import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import { Observable, tap } from 'rxjs';

/** One log line per request: method, url, status, duration, user. No bodies or tokens are logged. */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly log = new Logger('HTTP');

  intercept(ctx: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = ctx.switchToHttp().getRequest();
    const res = ctx.switchToHttp().getResponse();
    const start = Date.now();
    const done = (status: number) =>
      this.log.log(`${req.method} ${req.originalUrl ?? req.url} ${status} ${Date.now() - start}ms user=${req.user?.username ?? '-'}`);
    return next.handle().pipe(
      tap({ next: () => done(res.statusCode), error: (e) => done(e?.getStatus?.() ?? 500) }),
    );
  }
}
