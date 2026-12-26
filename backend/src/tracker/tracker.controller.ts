import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser, type AuthUserPayload } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateFoodLogDto } from './dto/create-food-log.dto';
import { ToggleWorkoutDto } from './dto/toggle-workout.dto';
import { UpsertWeightDto } from './dto/upsert-weight.dto';
import { TrackerService } from './tracker.service';

@UseGuards(JwtAuthGuard)
@Controller('tracker')
export class TrackerController {
  constructor(private readonly trackerService: TrackerService) {}

  @Get('daily')
  getDaily(
    @CurrentUser() user: AuthUserPayload,
    @Query('date') date?: string,
  ) {
    return this.trackerService.getDailyDashboard(user.userId, date);
  }

  @Post('workouts/toggle')
  toggleWorkout(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: ToggleWorkoutDto,
  ) {
    return this.trackerService.toggleWorkout(user.userId, dto);
  }

  @Post('weight')
  upsertWeight(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: UpsertWeightDto,
  ) {
    return this.trackerService.upsertWeight(user.userId, dto);
  }

  @Post('foods')
  createFood(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: CreateFoodLogDto,
  ) {
    return this.trackerService.createFoodLog(user.userId, dto);
  }

  @Delete('foods/:id')
  deleteFood(@CurrentUser() user: AuthUserPayload, @Param('id') id: string) {
    return this.trackerService.deleteFoodLog(user.userId, id);
  }
}