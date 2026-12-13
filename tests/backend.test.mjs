import 'reflect-metadata';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtemp, mkdir, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createOffer} from '../dist/shared/helpers/offer.js';
import {loadEnvironment} from '../dist/shared/helpers/environment.js';
import {validateImportedOffer} from '../dist/cli/import-validator.js';
import {getImportConfig} from '../dist/cli/import-config.js';
import {ImportCommand} from '../dist/cli/commands/import.command.js';
import {RestConfig} from '../dist/shared/libs/config/rest.config.js';

const sample = (await readFile(new URL('../mocks/test.tsv', import.meta.url), 'utf8')).trim().split('\n')[0];
const columns = sample.split('\t');
const environment = {
  PORT: '4000', DB_HOST: '127.0.0.1', DB_PORT: '27017', DB_NAME: 'test',
  DB_USER: 'test', DB_PASSWORD: 'test', SALT: 'test-salt', JWT_SECRET: 's'.repeat(32),
};

function changeColumns(changes) {
  const values = [...columns];
  for (const [index, value] of Object.entries(changes)) {
    values[Number(index)] = value;
  }
  return values.join('\t');
}

function withEnvironment(values, action) {
  const previous = {...process.env};
  try {
    for (const [key, value] of Object.entries(values)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
    return action();
  } finally {
    for (const key of Object.keys(process.env)) {
      if (!(key in previous)) {
        delete process.env[key];
      }
    }
    Object.assign(process.env, previous);
  }
}

async function runImport(context, filename, connectionError) {
  const calls = [];
  const errors = [];
  context.mock.method(console, 'info', () => undefined);
  context.mock.method(console, 'error', (message) => errors.push(message));
  const command = new ImportCommand({
    async connect() {
      calls.push('connect');
      if (connectionError) {
        throw connectionError;
      }
    },
    async disconnect() {calls.push('disconnect');},
  }, {
    async findOrCreate() {calls.push('user'); return {_id: '507f1f77bcf86cd799439011'};},
  }, {
    async create() {calls.push('offer');},
  });
  const previousExitCode = process.exitCode;
  process.exitCode = 0;
  try {
    await command.execute(filename, 'mongodb://127.0.0.1:27017/test', 'test-salt');
    return {calls, errors: errors.join('\n'), exitCode: process.exitCode};
  } finally {
    process.exitCode = previousExitCode;
  }
}

test('valid TSV preserves local image paths and accepts an absent avatar', async () => {
  const offer = createOffer(sample);
  const before = structuredClone(offer);
  await validateImportedOffer(offer);
  assert.deepEqual(offer, before);
  await validateImportedOffer(createOffer(changeColumns({16: ''})));
  await validateImportedOffer(createOffer(changeColumns({16: 'default.svg'})));
});

test('valid HTTP image references remain supported', async () => {
  const offer = createOffer(sample);
  offer.previewImage = 'https://example.com/room.jpg';
  offer.images = Array(6).fill('https://example.com/room.jpg');
  offer.user.avatarPath = 'https://example.com/avatar.png';
  await validateImportedOffer(offer);
});

const invalidRows = [
  ['short title', {0: 'tiny'}, /title/],
  ['long title', {0: 'x'.repeat(101)}, /title/],
  ['short description', {1: 'short'}, /description/],
  ['long description', {1: 'x'.repeat(1025)}, /description/],
  ['invalid calendar date', {2: '2026-02-31T12:00:00Z'}, /publication date/],
  ['unknown city', {3: 'London'}, /city/],
  ['empty preview', {4: ''}, /previewImage/],
  ['unsupported image protocol', {4: 'ftp://example.com/image.jpg'}, /previewImage/],
  ['five images', {5: columns[5].split(';').slice(0, 5).join(';')}, /6 images/],
  ['premium flag', {6: 'yes'}, /boolean/],
  ['favorite flag', {7: 'yes'}, /boolean/],
  ['rating below range', {8: '0'}, /rating/],
  ['rating above range', {8: '6'}, /rating/],
  ['rating precision', {8: '3.55'}, /rating/],
  ['unknown housing type', {9: 'castle'}, /housing type/],
  ['zero bedrooms', {10: '0'}, /bedrooms/],
  ['too many bedrooms', {10: '9'}, /bedrooms/],
  ['fractional bedrooms', {10: '1.5'}, /bedrooms/],
  ['zero guests', {11: '0'}, /maxAdults/],
  ['too many guests', {11: '11'}, /maxAdults/],
  ['low price', {12: '1'}, /price/],
  ['high price', {12: '100001'}, /price/],
  ['empty amenities', {13: ''}, /amenity/],
  ['duplicate amenities', {13: 'Breakfast;Breakfast'}, /amenities/],
  ['empty user name', {14: ''}, /user.name/],
  ['long user name', {14: 'x'.repeat(16)}, /user.name/],
  ['invalid email', {15: 'not-an-email'}, /user.email/],
  ['unsupported avatar format', {16: '/img/avatar.gif'}, /user.avatarPath/],
  ['misleading avatar query', {16: 'https://example.com/avatar.gif?name=.png'}, /user.avatarPath/],
  ['short password', {17: 'short'}, /user.password/],
  ['long password', {17: 'x'.repeat(13)}, /user.password/],
  ['unknown user type', {18: 'admin'}, /user type/],
  ['negative comment count', {19: '-1'}, /commentCount/],
  ['fractional comment count', {19: '1.5'}, /commentCount/],
  ['invalid latitude', {20: '999'}, /location.latitude/],
  ['invalid longitude', {21: '181'}, /location.longitude/],
];
for (const [name, changes, message] of invalidRows) {
  test(`TSV rejects ${name}`, async () => {
    await assert.rejects(async () => validateImportedOffer(createOffer(changeColumns(changes))), message);
  });
}

test('TSV accepts the specified field boundaries', async () => {
  await validateImportedOffer(createOffer(changeColumns({
    0: 'x'.repeat(10), 1: 'x'.repeat(20), 8: '1', 10: '1', 11: '1', 12: '100',
    14: 'x', 17: 'x'.repeat(6), 19: '0', 20: '-90', 21: '-180',
  })));
  await validateImportedOffer(createOffer(changeColumns({
    0: 'x'.repeat(100), 1: 'x'.repeat(1024), 8: '5', 10: '8', 11: '10', 12: '100000',
    14: 'x'.repeat(15), 17: 'x'.repeat(12), 20: '90', 21: '180',
  })));
});

test('import settings support one path and URL-encode credentials', () => {
  withEnvironment({...environment, DB_PASSWORD: 'test@password'}, () => {
    const config = getImportConfig(['./mocks/test.tsv']);
    assert.equal(config.uri, 'mongodb://test:test%40password@127.0.0.1:27017/test?authSource=admin');
    assert.equal(config.salt, environment.SALT);
  });
});

test('explicit import connection remains available', () => {
  assert.deepEqual(getImportConfig(['data.tsv', 'mongodb://localhost/test', 'salt']), {
    filename: 'data.tsv', uri: 'mongodb://localhost/test', salt: 'salt',
  });
  assert.throws(() => getImportConfig(['data.tsv', 'mongodb://localhost/test']), /аргументы/);
  assert.throws(() => getImportConfig(['data.tsv', 'http://localhost/test', 'salt']), /mongodb/);
});

test('import rejects missing configuration and invalid ports', () => {
  withEnvironment({...environment, SALT: ''}, () => {
    assert.throws(() => getImportConfig(['data.tsv']), /SALT/);
  });
  for (const port of ['0', '65536', '1.5', 'text']) {
    withEnvironment({...environment, DB_PORT: port}, () => {
      assert.throws(() => getImportConfig(['data.tsv']), /DB_PORT/);
    });
  }
});

test('REST and import settings work without a .env file', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'six-cities-env-'));
  const previousDirectory = process.cwd();
  try {
    process.chdir(directory);
    withEnvironment(environment, () => {
      const config = new RestConfig({info() {}});
      assert.equal(config.get('PORT'), 4000);
      assert.equal(getImportConfig(['data.tsv']).salt, environment.SALT);
    });
    withEnvironment({...environment, JWT_SECRET: ''}, () => {
      assert.throws(() => new RestConfig({info() {}}), /JWT_SECRET/);
    });
    await mkdir(join(directory, '.env'));
    assert.throws(() => loadEnvironment(), /загрузить конфигурацию/);
  } finally {
    process.chdir(previousDirectory);
    await rm(directory, {recursive: true, force: true});
  }
});

test('invalid first row writes neither user nor offer and closes the database', async (context) => {
  const directory = await mkdtemp(join(tmpdir(), 'six-cities-import-'));
  try {
    const filename = join(directory, 'invalid.tsv');
    await writeFile(filename, changeColumns({0: 'tiny', 12: '1', 14: 'x'.repeat(16)}) + '\n');
    const result = await runImport(context, filename);
    assert.equal(result.exitCode, 1);
    assert.deepEqual(result.calls, ['connect', 'disconnect']);
    assert.match(result.errors, /Строка 1/);
    assert.match(result.errors, /title/);
    assert.match(result.errors, /price/);
    assert.match(result.errors, /user.name/);
  } finally {
    await rm(directory, {recursive: true, force: true});
  }
});

test('import preserves completed rows and stops at the invalid second row', async (context) => {
  const directory = await mkdtemp(join(tmpdir(), 'six-cities-import-'));
  try {
    const filename = join(directory, 'partial.tsv');
    await writeFile(filename, [sample, changeColumns({12: '1'}), sample].join('\n'));
    const result = await runImport(context, filename);
    assert.equal(result.exitCode, 1);
    assert.deepEqual(result.calls, ['connect', 'user', 'offer', 'disconnect']);
    assert.match(result.errors, /Строка 2/);
  } finally {
    await rm(directory, {recursive: true, force: true});
  }
});

test('missing file closes an established connection', async (context) => {
  const result = await runImport(context, join(tmpdir(), 'six-cities-does-not-exist', 'data.tsv'));
  assert.equal(result.exitCode, 1);
  assert.deepEqual(result.calls, ['connect', 'disconnect']);
  assert.match(result.errors, /ENOENT/);
});

test('connection failure is reported without an unhandled rejection', async (context) => {
  const result = await runImport(context, 'data.tsv', new Error('Database unavailable'));
  assert.equal(result.exitCode, 1);
  assert.deepEqual(result.calls, ['connect']);
  assert.match(result.errors, /Database unavailable/);
});
