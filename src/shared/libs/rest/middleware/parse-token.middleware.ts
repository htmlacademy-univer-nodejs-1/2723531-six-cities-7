import type {NextFunction, Request, Response} from 'express';
import {jwtVerify} from 'jose';
import type {JWTPayload} from 'jose';
import {isValidObjectId} from 'mongoose';
import {StatusCodes} from 'http-status-codes';
import type {DocumentExists} from '../../../types/index.js';
import {JWT_ALGORITHM} from '../../../modules/auth/auth.constant.js';
import {HttpError} from '../errors/http-error.js';
import type {Middleware} from './middleware.interface.js';

export class ParseTokenMiddleware implements Middleware {
  constructor(
    private readonly jwtSecret: string,
    private readonly userService: DocumentExists,
  ) {}

  public async execute(req: Request, res: Response, next: NextFunction): Promise<void> {
    const authorization = req.get('Authorization');

    if (authorization === undefined) {
      next();
      return;
    }

    const token = /^Bearer\s+(\S+)\s*$/i.exec(authorization)?.[1];

    if (!token) {
      throw new HttpError(StatusCodes.UNAUTHORIZED, 'Передайте токен в формате Bearer <token>.');
    }

    let payload: JWTPayload;

    try {
      const verified = await jwtVerify(token, new TextEncoder().encode(this.jwtSecret), {
        algorithms: [JWT_ALGORITHM],
        requiredClaims: ['id', 'iat', 'exp'],
      });
      payload = verified.payload;
    } catch {
      throw new HttpError(StatusCodes.UNAUTHORIZED, 'Токен недействителен или срок его действия истёк.');
    }

    if (typeof payload.id !== 'string' || !isValidObjectId(payload.id)) {
      throw new HttpError(StatusCodes.UNAUTHORIZED, 'Токен содержит некорректный идентификатор пользователя.');
    }

    if (!await this.userService.exists(payload.id)) {
      throw new HttpError(StatusCodes.UNAUTHORIZED, 'Пользователь не найден.');
    }

    res.locals.userId = payload.id;
    next();
  }
}
