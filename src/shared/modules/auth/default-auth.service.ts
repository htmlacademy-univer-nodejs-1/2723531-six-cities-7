import {inject, injectable} from 'inversify';
import {SignJWT} from 'jose';
import {StatusCodes} from 'http-status-codes';
import type {DocumentType} from '@typegoose/typegoose';
import type {Config, RestSchema} from '../../libs/config/index.js';
import {HttpError} from '../../libs/rest/errors/http-error.js';
import {Component} from '../../types/index.js';
import type {LoginUserDto} from '../user/dto/login-user.dto.js';
import type {UserEntity} from '../user/user.entity.js';
import type {UserService} from '../user/user-service.interface.js';
import type {AuthService} from './auth-service.interface.js';
import {JWT_ALGORITHM, JWT_EXPIRED} from './auth.constant.js';

@injectable()
export class DefaultAuthService implements AuthService {
  constructor(
    @inject(Component.UserService) private readonly userService: UserService,
    @inject(Component.Config) private readonly config: Config<RestSchema>,
  ) {}

  public async verify(dto: LoginUserDto): Promise<DocumentType<UserEntity>> {
    const user = await this.userService.verifyUser(dto.email, dto.password, this.config.get('SALT'));

    if (!user) {
      throw new HttpError(StatusCodes.UNAUTHORIZED, 'Неверный email или пароль.', 'DefaultAuthService');
    }

    return user;
  }

  public async authenticate(user: DocumentType<UserEntity>): Promise<string> {
    const secret = new TextEncoder().encode(this.config.get('JWT_SECRET'));

    return new SignJWT({id: user._id.toString()})
      .setProtectedHeader({alg: JWT_ALGORITHM})
      .setIssuedAt()
      .setExpirationTime(JWT_EXPIRED)
      .sign(secret);
  }
}
