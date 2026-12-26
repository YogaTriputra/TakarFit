import { MealType } from '@prisma/client';
import {
  IsEnum,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  Min,
} from 'class-validator';

export class CreateFoodLogDto {
  @IsEnum(MealType)
  mealType: MealType;

  @IsString()
  foodName: string;

  @IsNumber()
  @Min(1)
  portionGrams: number;

  @IsNumber()
  @Min(0)
  calories: number;

  @IsNumber()
  @Min(0)
  carbsG: number;

  @IsNumber()
  @Min(0)
  proteinG: number;

  @IsNumber()
  @Min(0)
  fatG: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  fiberG?: number;

  @IsOptional()
  @IsObject()
  micronutrients?: Record<string, number>;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  loggedDate?: string;

  @IsOptional()
  @IsString()
  imageUrl?: string;
}