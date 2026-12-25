import { ActivityLevel, Gender } from '@prisma/client';
import {
  IsArray,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class UpsertAssessmentDto {
  @IsNumber()
  @Min(35)
  @Max(250)
  weightKg: number;

  @IsNumber()
  @Min(120)
  @Max(230)
  heightCm: number;

  @IsInt()
  @Min(15)
  @Max(90)
  age: number;

  @IsEnum(Gender)
  gender: Gender;

  @IsEnum(ActivityLevel)
  activityLevel: ActivityLevel;

  @IsOptional()
  @IsString()
  currentExerciseLevel?: string;

  @IsArray()
  @IsString({ each: true })
  physicalLimitations: string[];

  @IsNumber()
  @Min(35)
  @Max(220)
  targetWeightKg: number;
}