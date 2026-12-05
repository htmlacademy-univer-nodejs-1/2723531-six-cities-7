import type {DocumentType} from '@typegoose/typegoose';
import type {LoginUserDto} from '../user/dto/login-user.dto.js';
import type {UserEntity} from '../user/user.entity.js';

export interface AuthService {
  verify(dto: LoginUserDto): Promise<DocumentType<UserEntity>>;
  authenticate(user: DocumentType<UserEntity>): Promise<string>;
}
