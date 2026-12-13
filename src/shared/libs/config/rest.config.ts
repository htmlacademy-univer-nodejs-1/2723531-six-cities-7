import {inject, injectable} from 'inversify';
import type Config from './config.interface.js';
import type RestSchema from './rest.schema.js';
import {createRestSchema} from './rest.schema.js';
import type {Logger} from '../../logger/index.js';
import {Component} from '../../types/index.js';
import {loadEnvironment} from '../../helpers/environment.js';

@injectable()
export class RestConfig implements Config<RestSchema> {
  private readonly config: RestSchema;

  constructor(@inject(Component.Logger) private readonly logger: Logger) {
    loadEnvironment();

    const schema = createRestSchema();
    schema.validate({
      allowed: 'strict',
      output: (message: string) => this.logger.info(message),
    });

    this.config = schema.getProperties();
    this.logger.info(`Конфигурация проверена: параметров=${Object.keys(this.config).length}.`);
  }

  public get<T extends keyof RestSchema>(key: T): RestSchema[T] {
    return this.config[key];
  }
}
