import { IsEnum, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { LineItemType } from '@prisma/client';

export class LineItemDto {
  @IsEnum(LineItemType) type!: LineItemType;
  @IsOptional() @IsString() itemId?: string;
  @IsString() name!: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() unit?: string;
  @IsNumber() @Min(0) quantity!: number;
  @IsNumber() @Min(0) rate!: number;
  @IsOptional() @IsNumber() @Min(0) discount?: number;
  @IsOptional() @IsNumber() @Min(0) vatPercent?: number;
}
