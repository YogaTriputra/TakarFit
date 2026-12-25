import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { CurrentUser, type AuthUserPayload } from './current-user.decorator';
import { ClaimAccountDto } from './dto/claim-account.dto';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from './jwt-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('guest')
  createGuest() {
    return this.authService.createGuestSession();
  }

  @UseGuards(JwtAuthGuard)
  @Post('claim')
  claim(@CurrentUser() user: AuthUserPayload, @Body() dto: ClaimAccountDto) {
    return this.authService.claimAccount(user.userId, dto);
  }

  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  me(@CurrentUser() user: AuthUserPayload) {
    return this.authService.getMe(user.userId);
  }
}