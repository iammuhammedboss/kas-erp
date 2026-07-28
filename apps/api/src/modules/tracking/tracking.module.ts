import { Module } from '@nestjs/common';
import { TrackingController } from './tracking.controller';
import { PhotosModule } from '../photos/photos.module';

@Module({ imports: [PhotosModule], controllers: [TrackingController] })
export class TrackingModule {}
