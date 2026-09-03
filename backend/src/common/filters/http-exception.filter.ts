import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Error as MongooseError } from 'mongoose';

interface ErrorBody {
  statusCode: number;
  message: string;
  errors?: string[];
  path: string;
  timestamp: string;
}

/**
 * Turns every thrown error into one predictable JSON shape:
 *
 *   { statusCode, message, errors?, path, timestamp }
 *
 * The mobile client reads `message` for the banner and `errors` for
 * field-level detail, so it never has to branch on error format. Unexpected
 * errors are logged with their stack server-side but reported to the client as
 * a generic 500 — stack traces are not leaked over the wire.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const body = this.buildBody(exception, request.url);

    if (body.statusCode >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(
        `${request.method} ${request.url} -> ${body.statusCode}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    response.status(body.statusCode).json(body);
  }

  private buildBody(exception: unknown, path: string): ErrorBody {
    const timestamp = new Date().toISOString();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const payload = exception.getResponse();

      // ValidationPipe returns { message: string[] }; everything else a string.
      if (typeof payload === 'object' && payload !== null) {
        const raw = (payload as { message?: string | string[] }).message;
        const errors = Array.isArray(raw) ? raw : undefined;
        const message = Array.isArray(raw)
          ? (raw[0] ?? 'Validation failed')
          : (raw ?? exception.message);
        return { statusCode: status, message, errors, path, timestamp };
      }

      return { statusCode: status, message: String(payload), path, timestamp };
    }

    // A cast error means a malformed id reached the driver — that is a bad request.
    if (exception instanceof MongooseError.CastError) {
      return {
        statusCode: HttpStatus.BAD_REQUEST,
        message: 'Malformed identifier',
        path,
        timestamp,
      };
    }

    if (exception instanceof MongooseError.ValidationError) {
      const errors = Object.values(exception.errors).map((error) => error.message);
      return {
        statusCode: HttpStatus.BAD_REQUEST,
        message: errors[0] ?? 'Validation failed',
        errors,
        path,
        timestamp,
      };
    }

    if ((exception as { code?: number }).code === 11000) {
      return {
        statusCode: HttpStatus.CONFLICT,
        message: 'That value is already taken',
        path,
        timestamp,
      };
    }

    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Something went wrong. Please try again.',
      path,
      timestamp,
    };
  }
}
