import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable, map } from 'rxjs';

export interface ApiResponse<T> {
  data: T;
  message: string;
}

/**
 * Guarantees the `{ data, message }` envelope on every successful response.
 *
 * Controllers normally return that shape themselves (so the message can be
 * specific); this interceptor wraps anything that does not, which keeps the
 * contract uniform without forcing boilerplate into simple handlers. Mongoose
 * documents are serialised through their schema `toJSON`, which is where `_id`
 * becomes `id` and `passwordHash` is stripped.
 */
@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, ApiResponse<unknown>> {
  intercept(_context: ExecutionContext, next: CallHandler<T>): Observable<ApiResponse<unknown>> {
    return next.handle().pipe(
      map((payload) => {
        if (
          payload !== null &&
          typeof payload === 'object' &&
          'data' in (payload as Record<string, unknown>)
        ) {
          const envelope = payload as unknown as ApiResponse<unknown>;
          return { data: envelope.data, message: envelope.message ?? 'OK' };
        }
        return { data: payload as unknown, message: 'OK' };
      }),
    );
  }
}
