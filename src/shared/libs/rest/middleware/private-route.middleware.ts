import type {NextFunction, Request, Response} from 'express';
import {requireUserId} from '../helpers/request-user.js';
import type {Middleware} from './middleware.interface.js';

export class PrivateRouteMiddleware implements Middleware {
  public execute(_req: Request, res: Response, next: NextFunction): void {
    requireUserId(res);
    next();
  }
}
