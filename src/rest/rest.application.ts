import {fileURLToPath} from 'node:url';
import {inject, injectable} from 'inversify';
import type {Logger} from '../shared/logger/index.js';
import type {Config, RestSchema} from '../shared/libs/config/index.js';
import type {DatabaseClient} from '../shared/libs/database-client/index.js';
import {Component} from '../shared/types/index.js';
import {getMongoURI} from '../shared/helpers/index.js';
import express from 'express';
import cors from 'cors';
import {StatusCodes} from 'http-status-codes';
import asyncHandler from 'express-async-handler';
import {HttpError, ParseTokenMiddleware, STATIC_FILES_ROUTE} from '../shared/libs/rest/index.js';
import type {UserService} from '../shared/modules/user/user-service.interface.js';
import type {Express} from 'express';
import type {Controller, ExceptionFilter} from '../shared/libs/rest/index.js';
import {AVATAR_URL_PATH, DEFAULT_AVATAR_FILENAME} from '../shared/modules/user/user.constant.js';

@injectable()
export class RestApplication {
  private server: Express;
  constructor(
    @inject(Component.Logger) private readonly logger: Logger,
    @inject(Component.Config) private readonly config: Config<RestSchema>,
    @inject(Component.DatabaseClient) private readonly databaseClient: DatabaseClient,
    @inject(Component.ExceptionFilter) private readonly exceptionFilter: ExceptionFilter,
    @inject(Component.ValidationExceptionFilter) private readonly validationExceptionFilter: ExceptionFilter,
    @inject(Component.HttpExceptionFilter) private readonly httpExceptionFilter: ExceptionFilter,
    @inject(Component.UserController) private readonly userController: Controller,
    @inject(Component.OfferController) private readonly offerController: Controller,
    @inject(Component.CommentController) private readonly commentController: Controller,
    @inject(Component.UserService) private readonly userService: UserService,
  ) {
    this.server = express();
  }

  private async initDatabase(): Promise<void> {
    const uri = getMongoURI(
      this.config.get('DB_USER'),
      this.config.get('DB_PASSWORD'),
      this.config.get('DB_HOST'),
      this.config.get('DB_PORT'),
      this.config.get('DB_NAME'),
    );

    await this.databaseClient.connect(uri);
  }

  private async initServer(): Promise<void> {
    const port = this.config.get('PORT');

    await new Promise<void>((resolve, reject) => {
      this.server.listen(port, (error?: Error) => {
        if (error) {
          reject(error);
          return;
        }

        resolve();
      });
    });

    this.logger.info(`Сервер запущен на порту ${port}.`);
  }

  private initMiddleware(): void {
    this.server.use(cors());
    this.server.use(express.json());
    this.server.get([`${AVATAR_URL_PATH}/${DEFAULT_AVATAR_FILENAME}`, `${STATIC_FILES_ROUTE}/${DEFAULT_AVATAR_FILENAME}`], (_req, res) => {
      res.sendFile(fileURLToPath(new URL('../../markup/img/avatar.svg', import.meta.url)));
    });
    this.server.use(AVATAR_URL_PATH, express.static(this.config.get('UPLOAD_DIRECTORY'), {
      index: false,
      dotfiles: 'ignore',
      setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
    }));
    this.server.use(STATIC_FILES_ROUTE, express.static(this.config.get('STATIC_DIRECTORY_PATH'), {
      index: false,
      dotfiles: 'ignore',
      setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
    }));
    const parseToken = new ParseTokenMiddleware(this.config.get('JWT_SECRET'), this.userService);
    this.server.use(asyncHandler(parseToken.execute.bind(parseToken)));
  }

  private initControllers(): void {
    this.server.use('/users', this.userController.router);
    this.server.use('/offers', this.offerController.router);
    this.server.use('/offers', this.commentController.router);
  }

  private initExceptionFilters(): void {
    this.server.use((_req, _res, next) => {
      next(new HttpError(StatusCodes.NOT_FOUND, 'Ресурс не найден.'));
    });
    this.server.use(this.validationExceptionFilter.handle.bind(this.validationExceptionFilter));
    this.server.use(this.httpExceptionFilter.handle.bind(this.httpExceptionFilter));
    this.server.use(this.exceptionFilter.handle.bind(this.exceptionFilter));
  }

  public async init(): Promise<void> {
    await this.initDatabase();

    try {
      this.initMiddleware();
      this.initControllers();
      this.initExceptionFilters();
      await this.initServer();
      this.logger.info('RestApplication initialized');
      this.logger.info(`Порт приложения: ${this.config.get('PORT')}`);
    } catch (error: unknown) {
      try {
        await this.databaseClient.disconnect();
      } catch {
        this.logger.warn('Не удалось закрыть соединение с MongoDB после ошибки запуска.');
      }

      throw error;
    }
  }
}
