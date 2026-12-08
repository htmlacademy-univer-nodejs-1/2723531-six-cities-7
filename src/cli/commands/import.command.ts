import {inject, injectable} from 'inversify';
import chalk from 'chalk';
import type {CommandInterface} from './command.interface.js';
import {TSVFileReader} from '../../shared/libs/file-reader/index.js';
import {createOffer, getErrorMessage} from '../../shared/helpers/index.js';
import type {DatabaseClient} from '../../shared/libs/database-client/index.js';
import type {UserService} from '../../shared/modules/user/index.js';
import type {OfferService} from '../../shared/modules/offer/index.js';
import {Component} from '../../shared/types/index.js';
import {getImportConfig} from '../import-config.js';
import {validateImportedOffer} from '../import-validator.js';

@injectable()
export class ImportCommand implements CommandInterface {
  constructor(
    @inject(Component.DatabaseClient) private readonly databaseClient: DatabaseClient,
    @inject(Component.UserService) private readonly userService: UserService,
    @inject(Component.OfferService) private readonly offerService: OfferService,
  ) {}

  public getName(): string {
    return '--import';
  }

  private async onImportedLine(line: string, lineNumber: number, salt: string): Promise<void> {
    try {
      const offer = createOffer(line);
      await validateImportedOffer(offer);
      const user = await this.userService.findOrCreate(offer.user, salt);

      await this.offerService.create({
        title: offer.title,
        description: offer.description,
        postDate: offer.postDate,
        city: offer.city,
        previewImage: offer.previewImage,
        images: offer.images,
        isPremium: offer.isPremium,
        type: offer.type,
        bedrooms: offer.bedrooms,
        maxAdults: offer.maxAdults,
        price: offer.price,
        amenities: offer.amenities,
        userId: user._id.toString(),
        location: offer.location,
      });
    } catch (error: unknown) {
      throw new Error(`Строка ${lineNumber}: ${getErrorMessage(error)}`);
    }
  }

  private onCompleteImport(count: number): void {
    console.info(chalk.green(`Импорт завершён. Предложений: ${count}.`));
  }

  public async execute(...parameters: string[]): Promise<void> {
    let reader: TSVFileReader | undefined;
    let connected = false;

    try {
      const {filename, uri, salt} = getImportConfig(parameters);
      reader = new TSVFileReader(filename);
      reader.on('line', async (
        line: string,
        lineNumber: number,
        resolve: () => void,
        reject: (error: unknown) => void,
      ) => {
        try {
          await this.onImportedLine(line, lineNumber, salt);
          resolve();
        } catch (error: unknown) {
          reject(error);
        }
      });
      reader.on('end', (count: number) => this.onCompleteImport(count));

      await this.databaseClient.connect(uri.trim());
      connected = true;
      await reader.read();
    } catch (error: unknown) {
      process.exitCode = 1;
      console.error(chalk.red(`Не удалось импортировать файл: ${parameters[0] ?? 'не указан'}`));
      console.error(chalk.red(getErrorMessage(error)));
    } finally {
      reader?.removeAllListeners();

      if (connected) {
        try {
          await this.databaseClient.disconnect();
        } catch (error: unknown) {
          process.exitCode = 1;
          console.error(chalk.red(`Не удалось закрыть соединение с MongoDB: ${getErrorMessage(error)}`));
        }
      }
    }
  }
}
