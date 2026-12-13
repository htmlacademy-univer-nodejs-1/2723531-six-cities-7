import {inject, injectable} from 'inversify';
import {StatusCodes} from 'http-status-codes';
import type {NextFunction, Request, Response} from 'express';
import {Component} from '../../../types/index.js';
import type {Logger} from '../../../logger/index.js';
import {createErrorObject} from '../../../helpers/common.js';
import {HttpError} from '../errors/http-error.js';
import {ApplicationError} from '../types/application-error.enum.js';
import type {ExceptionFilter} from './exception-filter.interface.js';

@injectable()
export class HttpErrorExceptionFilter implements ExceptionFilter {
  constructor(@inject(Component.Logger) private readonly logger: Logger) {}

  public handle(error: unknown, req: Request, res: Response, next: NextFunction): void {
    let httpError = error;

    if (error instanceof SyntaxError && 'type' in error && error.type === 'entity.parse.failed') {
      httpError = new HttpError(StatusCodes.BAD_REQUEST, 'Некорректный JSON в теле запроса.');
    } else if (error instanceof Error && 'type' in error && error.type === 'entity.too.large') {
      httpError = new HttpError(StatusCodes.REQUEST_TOO_LONG, 'Тело запроса слишком большое.');
    }

    if (!(httpError instanceof HttpError) || res.headersSent) {
      next(error);
      return;
    }

    this.logger.warn(`HTTP-ошибка: method=${req.method}, status=${httpError.httpStatusCode}.`);
    res.status(httpError.httpStatusCode).json(createErrorObject(ApplicationError.CommonError, httpError.message));
  }
}
