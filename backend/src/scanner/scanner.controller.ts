import {
  Body,
  Controller,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentUser, type AuthUserPayload } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ScannerService, type UploadedImageFile } from './scanner.service';

@UseGuards(JwtAuthGuard)
@Controller('scanner')
export class ScannerController {
  constructor(private readonly scannerService: ScannerService) {}

  @Post('analyze')
  @UseInterceptors(
    FileInterceptor('image', {
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  analyze(
    @CurrentUser() user: AuthUserPayload,
    @UploadedFile() file: UploadedImageFile | undefined,
    @Body('note') note?: string,
  ) {
    return this.scannerService.analyzeFoodImage(user.userId, file, note);
  }
}