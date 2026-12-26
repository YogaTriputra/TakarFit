import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { CurrentUser, type AuthUserPayload } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SaveScheduleDto } from './dto/save-schedule.dto';
import { WorkoutsService } from './workouts.service';

@UseGuards(JwtAuthGuard)
@Controller('workouts')
export class WorkoutsController {
  constructor(private readonly workoutsService: WorkoutsService) {}

  @Get('catalog')
  getCatalog(@CurrentUser() user: AuthUserPayload) {
    return this.workoutsService.getCatalog(user.userId);
  }

  @Get('schedule')
  getSchedule(@CurrentUser() user: AuthUserPayload) {
    return this.workoutsService.getSchedule(user.userId);
  }

  @Put('schedule')
  saveSchedule(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: SaveScheduleDto,
  ) {
    return this.workoutsService.saveSchedule(user.userId, dto);
  }
}