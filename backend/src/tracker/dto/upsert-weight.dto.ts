import { IsNumber, IsOptional, IsString, Matches, Max, Min } from 'class-validator';

export class UpsertWeightDto {
  @IsNumber()
  @Min(30)
  @Max(250)
  weightKg: number;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date?: string;

  @IsOptional()
  @IsString()
  note?: string;
}