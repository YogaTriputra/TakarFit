import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { CurrentUser, type AuthUserPayload } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UpsertAssessmentDto } from './dto/upsert-assessment.dto';
import { ProfileService } from './profile.service';

@UseGuards(JwtAuthGuard)
@Controller('profile')
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  @Get()
  getProfile(@CurrentUser() user: AuthUserPayload) {
    return this.profileService.getProfile(user.userId);
  }

  @Put('assessment')
  upsertAssessment(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: UpsertAssessmentDto,
  ) {
    return this.profileService.upsertAssessment(user.userId, dto);
  }
}