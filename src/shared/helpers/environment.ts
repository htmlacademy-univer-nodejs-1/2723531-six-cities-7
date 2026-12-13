import dotenv from 'dotenv';

export function loadEnvironment(): void {
  const {error} = dotenv.config({quiet: true});

  if (error && (!('code' in error) || error.code !== 'ENOENT')) {
    throw new Error('Не удалось загрузить конфигурацию приложения.');
  }
}
