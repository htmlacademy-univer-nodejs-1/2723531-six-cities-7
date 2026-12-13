import 'reflect-metadata';
import type {RestApplication} from './rest/rest.application.js';
import {createRestApplicationContainer} from './rest/rest.container.js';
import {Component} from './shared/types/index.js';
import {getErrorMessage} from './shared/helpers/index.js';

async function bootstrap(): Promise<void> {
  const container = createRestApplicationContainer();
  const application = container.get<RestApplication>(Component.RestApplication);
  await application.init();
}

try {
  await bootstrap();
} catch (error: unknown) {
  console.error(`Не удалось запустить REST API: ${getErrorMessage(error)}`);
  process.exitCode = 1;
}
