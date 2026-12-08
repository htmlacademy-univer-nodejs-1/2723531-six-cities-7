import {inject, injectable} from 'inversify';
import {StatusCodes} from 'http-status-codes';
import type {NextFunction, Request, Response} from 'express';
import type {Logger} from '../../../logger/index.js';
import {Component} from '../../../types/index.js';
import {createErrorObject} from '../../../helpers/common.js';
import {ApplicationError} from '../types/application-error.enum.js';
import type {ExceptionFilter} from './exception-filter.interface.js';

@injectable()
export class AppExceptionFilter implements ExceptionFilter {
  constructor(@inject(Component.Logger) private readonly logger: Logger) {}

  public handle(error: unknown, req: Request, res: Response, next: NextFunction): void {
    if (res.headersSent) {
      next(error);
      return;
    }

    this.logger.error(`Ошибка сервера при обработке запроса: method=${req.method}.`, {
      name: error instanceof Error ? error.name : 'Error',
      message: 'Внутренняя ошибка сервера.',
    });
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json(createErrorObject(ApplicationError.ServiceError, 'Внутренняя ошибка сервера.'));
  }
}
