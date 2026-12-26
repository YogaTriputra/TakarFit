import { IsInt, IsUUID, Max, Min } from 'class-validator';

export class ApplyWorkoutSwapDto {
  @IsUUID()
  exerciseId: string;

  @IsInt()
  @Min(10)
  @Max(240)
  durationMinutes: number;
}