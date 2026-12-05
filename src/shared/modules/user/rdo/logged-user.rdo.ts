import {Expose, Type} from 'class-transformer';
import {UserRdo} from './user.rdo.js';

export class LoggedUserRdo {
  @Expose()
  public token!: string;

  @Expose()
  @Type(() => UserRdo)
  public user!: UserRdo;
}
