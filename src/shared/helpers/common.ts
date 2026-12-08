import {plainToInstance} from 'class-transformer';
import type {ClassConstructor} from 'class-transformer';
import type {ValidationError as ClassValidationError} from 'class-validator';
import {ApplicationError} from '../libs/rest/types/application-error.enum.js';
import type {ValidationErrorField} from '../libs/rest/types/validation-error-field.type.js';

export function generateRandomValue(minimum: number, maximum: number, decimalPlaces = 0): number {
  return +((Math.random() * (maximum - minimum)) + minimum).toFixed(decimalPlaces);
}

export function getRandomItems<T>(items: T[]): T[] {
  const startPosition = generateRandomValue(0, items.length - 1);
  const endPosition = startPosition + generateRandomValue(startPosition, items.length);
  return items.slice(startPosition, endPosition);
}

export function getRandomItem<T>(items: T[]): T {
  return items[generateRandomValue(0, items.length - 1)];
}

export function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : '';
}

export function fillDTO<T, V>(dto: ClassConstructor<T>, plainObjects: V[]): T[];
export function fillDTO<T, V>(dto: ClassConstructor<T>, plainObject: V): T;
export function fillDTO<T, V>(
  dto: ClassConstructor<T>,
  data: V | V[],
): T | T[] {
  return plainToInstance(dto, data, {
    excludeExtraneousValues: true,
  });
}

export function createErrorObject(errorType: ApplicationError, error: string, details: ValidationErrorField[] = []) {
  return {errorType, error, details};
}

export function reduceValidationErrors(errors: ClassValidationError[], parent = ''): ValidationErrorField[] {
  return errors.flatMap((error) => {
    const property = parent ? `${parent}.${error.property}` : error.property;
    const messages = Object.values(error.constraints ?? {});
    const details = messages.length > 0 ? [{property, messages}] : [];
    return [...details, ...reduceValidationErrors(error.children ?? [], property)];
  });
}
