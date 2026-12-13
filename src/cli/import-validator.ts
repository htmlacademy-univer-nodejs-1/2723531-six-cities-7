import {plainToInstance, Type} from 'class-transformer';
import {IsBoolean, IsDefined, IsInt, IsNumber, IsOptional, IsUrl, Matches, Max, Min, validate, ValidateNested} from 'class-validator';
import type {Offer} from '../shared/types/index.js';
import {reduceValidationErrors} from '../shared/helpers/common.js';
import {CreateOfferDto} from '../shared/modules/offer/dto/create-offer.dto.js';
import {CreateUserDto} from '../shared/modules/user/dto/create-user.dto.js';
import {DEFAULT_AVATAR_FILENAME} from '../shared/modules/user/user.constant.js';

const VALIDATION_BASE_URL = 'http://localhost';
const AVATAR_URL_OPTIONS = {protocols: ['http', 'https'], 'require_protocol': true, 'require_tld': false};

class ImportedUserDto extends CreateUserDto {
  @IsOptional()
  @IsUrl(AVATAR_URL_OPTIONS)
  @Matches(/^[^?#]*\.(?:jpg|png)(?:[?#].*)?$/i, {message: 'avatarPath must reference a JPG or PNG image'})
  declare avatarPath?: string;
}

class ImportedOfferDto extends CreateOfferDto {
  @IsBoolean()
  public isFavorite!: boolean;

  @IsNumber({maxDecimalPlaces: 1})
  @Min(1)
  @Max(5)
  public rating!: number;

  @IsInt()
  @Min(0)
  public commentCount!: number;

  @IsDefined()
  @ValidateNested()
  @Type(() => ImportedUserDto)
  public user!: ImportedUserDto;
}

function getValidationUrl(value: string): string {
  if (!value) {
    return value;
  }

  try {
    return new URL(value, VALIDATION_BASE_URL).href;
  } catch {
    return value;
  }
}

export async function validateImportedOffer(offer: Offer): Promise<void> {
  const avatarPath = offer.user.avatarPath;
  const isDefaultAvatar = avatarPath === DEFAULT_AVATAR_FILENAME || avatarPath === '/img/avatar.svg';
  const instance = plainToInstance(ImportedOfferDto, {
    ...offer,
    previewImage: getValidationUrl(offer.previewImage),
    images: offer.images.map(getValidationUrl),
    user: {...offer.user, avatarPath: avatarPath && !isDefaultAvatar ? getValidationUrl(avatarPath) : undefined},
  });
  const errors = await validate(instance, {
    whitelist: true,
    forbidNonWhitelisted: true,
    validationError: {target: false, value: false},
  });

  if (errors.length > 0) {
    const messages = reduceValidationErrors(errors)
      .map((field) => `${field.property}: ${field.messages.join(' ')}`);
    throw new Error(messages.join('; '));
  }
}
