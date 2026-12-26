import { Body, Controller, Delete, Get, Post, UseGuards } from '@nestjs/common';
import { CurrentUser, type AuthUserPayload } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CoachService } from './coach.service';
import { ApplyWorkoutSwapDto } from './dto/apply-workout-swap.dto';
import { SendChatDto } from './dto/send-chat.dto';

@UseGuards(JwtAuthGuard)
@Controller('coach')
export class CoachController {
  constructor(private readonly coachService: CoachService) {}

  @Get('context')
  getContext(@CurrentUser() user: AuthUserPayload) {
    return this.coachService.getContextAndHistory(user.userId);
  }

  @Post('chat')
  sendChat(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: SendChatDto,
  ) {
    return this.coachService.sendMessage(user.userId, dto.message);
  }

  @Post('apply-workout-swap')
  applySwap(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: ApplyWorkoutSwapDto,
  ) {
    return this.coachService.applyWorkoutSwap(user.userId, dto);
  }

  @Delete('history')
  clearHistory(@CurrentUser() user: AuthUserPayload) {
    return this.coachService.clearHistory(user.userId);
  }
}