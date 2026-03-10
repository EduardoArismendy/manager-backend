import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest();
    const { method, url, user } = req;
    const requestId = req.headers['x-request-id'];
    const start = Date.now();

    return next.handle().pipe(
      tap({
        next: () => {
          const duration = Date.now() - start;
          this.logger.log({
            requestId,
            method,
            url,
            statusCode: context.switchToHttp().getResponse().statusCode,
            userId: user?.id,
            duration,
          });
        },
        error: (error) => {
          this.logger.error({
            requestId,
            method,
            url,
            userId: user?.id,
            error: error.message,
            duration: Date.now() - start,
          });
        },
      }),
    );
  }
}
