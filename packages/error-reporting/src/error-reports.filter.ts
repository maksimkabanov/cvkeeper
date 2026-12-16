import {
  Catch,
  HttpException,
  HttpStatus,
  type ArgumentsHost,
  type INestApplication,
} from "@nestjs/common";
import { BaseExceptionFilter } from "@nestjs/core";
import type { Request } from "express";
import { reportError } from "./error-reports";

/**
 * The answer Nest gives without it, plus a report when the error is not an
 * answer on purpose: 4xx refusals and 503 (busy, try again) are.
 */
@Catch()
export class ErrorReportsFilter extends BaseExceptionFilter {
  override catch(exception: unknown, host: ArgumentsHost): void {
    const status = statusOf(exception);
    if (status >= 500 && status !== (HttpStatus.SERVICE_UNAVAILABLE as number)) {
      const request = host.switchToHttp().getRequest<Request>();
      const route = (request.route as { path?: unknown } | undefined)?.path;
      reportError(exception, {
        method: request.method,
        route: typeof route === "string" ? route : undefined,
      });
    }
    super.catch(exception, host);
  }
}

/** The status Nest answers with. */
function statusOf(exception: unknown): number {
  if (exception instanceof HttpException) return exception.getStatus();
  // Errors of Express' own middleware, such as a body that is too large
  const { statusCode } = (exception ?? {}) as { statusCode?: unknown };
  return typeof statusCode === "number" ? statusCode : 500;
}

/** Puts the filter on the whole app; part of each app's `configureApp`. */
export function useErrorReports(app: INestApplication): void {
  app.useGlobalFilters(new ErrorReportsFilter(app.getHttpAdapter()));
}
