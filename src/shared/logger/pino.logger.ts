import {pino} from 'pino';
import {injectable} from 'inversify';
import type {Logger as PinoInstance} from 'pino';
import type {Logger} from './logger.interface.js';

@injectable()
export class PinoLogger implements Logger {
  private readonly logger: PinoInstance;

  constructor() {
    this.logger = pino();
  }

  public debug(message: string, ...parameters: unknown[]): void {
    const log: Logger['debug'] = this.logger.debug.bind(this.logger);
    log(message, ...parameters);
  }

  public error(message: string, error: Error, ...parameters: unknown[]): void {
    this.logger.error(error, message, ...parameters);
  }

  public info(message: string, ...parameters: unknown[]): void {
    const log: Logger['info'] = this.logger.info.bind(this.logger);
    log(message, ...parameters);
  }

  public warn(message: string, ...parameters: unknown[]): void {
    const log: Logger['warn'] = this.logger.warn.bind(this.logger);
    log(message, ...parameters);
  }
}
