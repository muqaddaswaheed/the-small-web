import {
  Catch,
  HttpException,
  HttpStatus,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Response } from 'express';
import { AppError, errorBody, type ErrorBody } from '../errors/app-errors.js';

/**
 * Gives every error response the same shape (`ErrorBody`), including the 400s
 * from validation and body parsing and the 404 for unknown routes. Unexpected
 * errors are logged and answered with a generic 500 that reveals nothing.
 */
@Catch()
export class HttpErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpErrorFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const body = this.toBody(exception);
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(body.statusCode)
      .json(body);
  }

  private toBody(exception: unknown): ErrorBody {
    if (exception instanceof AppError) {
      return exception.getResponse() as ErrorBody;
    }

    if (exception instanceof HttpException) {
      const response = exception.getResponse();
      const message =
        typeof response === 'string'
          ? response
          : ((response as { message?: string | string[] }).message ??
            exception.message);
      return errorBody(exception.getStatus(), message);
    }

    // Errors from Express middleware (such as the body parser) carry a 4xx status.
    const status = clientErrorStatus(exception);
    if (status !== null) {
      return errorBody(status, 'The request could not be processed');
    }

    this.logger.error(exception);
    return errorBody(
      HttpStatus.INTERNAL_SERVER_ERROR,
      'Something went wrong on the server',
    );
  }
}

function clientErrorStatus(exception: unknown): number | null {
  const status = (exception as { status?: unknown } | null)?.status;
  return typeof status === 'number' && status >= 400 && status < 500
    ? status
    : null;
}
