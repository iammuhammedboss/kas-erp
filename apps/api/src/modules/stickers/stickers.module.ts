import { Module } from '@nestjs/common';
import { StickersController } from './stickers.controller';

@Module({ controllers: [StickersController] })
export class StickersModule {}
