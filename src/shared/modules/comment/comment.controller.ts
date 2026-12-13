import {BaseController, DocumentExistsMiddleware, PrivateRouteMiddleware, ValidateDtoMiddleware, ValidateObjectIdMiddleware} from '../../libs/rest/index.js';
import {inject, injectable, injectFromBase} from 'inversify';
import {Component, HttpMethod} from '../../types/index.js';
import type {Logger} from '../../logger/index.js';
import type {CommentService} from './comment-service.interface.js';
import type {Request, Response} from 'express';
import {fillDTO} from '../../helpers/index.js';
import {requireUserId} from '../../libs/rest/helpers/request-user.js';
import {CommentRdo} from './rdo/comment.rdo.js';
import type {OfferService} from '../offer/index.js';
import {CreateCommentDto} from './dto/create-comment.dto.js';

@injectable()
@injectFromBase({extendConstructorArguments: false, extendProperties: true})
export class CommentController extends BaseController {
  constructor(
    @inject(Component.Logger) logger: Logger,
    @inject(Component.CommentService) private readonly commentService: CommentService,
    @inject(Component.OfferService) offerService: OfferService,
  ) {
    super(logger);
    this.addRoute({
      path: '/:offerId/comments',
      method: HttpMethod.Post,
      handler: this.create,
      middlewares: [
        new PrivateRouteMiddleware(),
        new ValidateObjectIdMiddleware('offerId'),
        new ValidateDtoMiddleware(CreateCommentDto, {whitelist: true, forbidNonWhitelisted: true}),
        new DocumentExistsMiddleware(offerService, 'offerId', 'Предложение не найдено.'),
      ],
    });
  }

  public async create(
    req: Request<Request['params'], unknown, Omit<CreateCommentDto, 'offerId' | 'userId'>>,
    res: Response,
  ): Promise<void> {
    const offerId = req.params.offerId as string;

    const {text, rating} = req.body;
    const userId = requireUserId(res);

    const comment = await this.commentService.create({offerId, text, rating, userId});
    const response = fillDTO(CommentRdo, comment.toObject({virtuals: true}));
    this.sendCreated(res, response);
  }
}
