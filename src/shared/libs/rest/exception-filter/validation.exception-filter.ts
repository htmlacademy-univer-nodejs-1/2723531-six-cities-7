import {inject, injectable} from 'inversify';
import type {NextFunction, Request, Response} from 'express';
import {Component} from '../../../types/index.js';
import type {Logger} from '../../../logger/index.js';
import {createErrorObject} from '../../../helpers/common.js';
import {ValidationError} from '../errors/validation.error.js';
import {ApplicationError} from '../types/application-error.enum.js';
import type {ExceptionFilter} from './exception-filter.interface.js';

@injectable()
export class ValidationExceptionFilter implements ExceptionFilter {
  constructor(@inject(Component.Logger) private readonly logger: Logger) {}

  public handle(error: unknown, req: Request, res: Response, next: NextFunction): void {
    if (!(error instanceof ValidationError) || res.headersSent) {
      next(error);
      return;
    }

    this.logger.warn(`Ошибка валидации: method=${req.method}, fields=${error.details.map((field) => field.property).join(',')}.`);
    res.status(error.httpStatusCode).json(createErrorObject(ApplicationError.ValidationError, error.message, error.details));
  }
}
