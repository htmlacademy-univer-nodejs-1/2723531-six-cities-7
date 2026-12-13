import {getMongoURI, loadEnvironment} from '../shared/helpers/index.js';

const IMPORT_ENVIRONMENT_FIELDS = ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD', 'SALT'] as const;

type ImportConfig = {
  filename: string;
  uri: string;
  salt: string;
};

export function getImportConfig(parameters: string[]): ImportConfig {
  const [filename, explicitUri, explicitSalt] = parameters;

  if ((parameters.length !== 1 && parameters.length !== 3) || !filename?.trim()) {
    throw new Error('Укажите аргументы: --import <path> [<uri> <salt>].');
  }

  let uri: string;
  let salt: string;

  if (parameters.length === 3) {
    if (!explicitUri.trim() || !explicitSalt.trim()) {
      throw new Error('URI базы данных и соль не должны быть пустыми.');
    }

    uri = explicitUri.trim();
    salt = explicitSalt;
  } else {
    loadEnvironment();
    const [host, portValue, databaseName, username, password, passwordSalt] = IMPORT_ENVIRONMENT_FIELDS.map((field) => {
      const value = process.env[field];

      if (!value?.trim()) {
        throw new Error(`Не задана переменная окружения: ${field}.`);
      }

      return value;
    });
    const port = Number(portValue);

    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error('DB_PORT должен быть целым числом от 1 до 65535.');
    }

    uri = getMongoURI(username, password, host, port, databaseName);
    salt = passwordSalt;
  }

  if (!/^mongodb(?:\+srv)?:\/\//.test(uri)) {
    throw new Error('Адрес базы данных должен начинаться с mongodb:// или mongodb+srv://.');
  }

  return {filename: filename.trim(), uri, salt};
}
