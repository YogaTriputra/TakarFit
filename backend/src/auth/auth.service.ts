import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import type { ClaimAccountDto } from './dto/claim-account.dto';
import type { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  private async buildAuthResponse(
    user: {
      id: string;
      email: string | null;
      name: string | null;
      isGuest: boolean;
    },
    hasCompletedAssessment: boolean,
  ) {
    const token = await this.jwtService.signAsync({
      sub: user.id,
      isGuest: user.isGuest,
    });

    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        isGuest: user.isGuest,
      },
      hasCompletedAssessment,
    };
  }

  async createGuestSession() {
    const user = await this.prisma.user.create({
      data: {
        isGuest: true,
        name: 'Tamu',
      },
    });

    return this.buildAuthResponse(user, false);
  }

  async claimAccount(userId: string, dto: ClaimAccountDto) {
    const currentUser = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { bodyProfile: true },
    });

    if (!currentUser) {
      throw new UnauthorizedException('Sesi pengguna tidak ditemukan.');
    }
    if (!currentUser.isGuest) {
      throw new BadRequestException('Akun ini sudah terdaftar permanen.');
    }

    const emailNormalized = dto.email.trim().toLowerCase();
    const existingEmail = await this.prisma.user.findUnique({
      where: { email: emailNormalized },
    });
    if (existingEmail) {
      throw new ConflictException('Email sudah digunakan akun lain.');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: {
        email: emailNormalized,
        passwordHash,
        name: dto.name?.trim() || currentUser.name || 'Pengguna TakarFit',
        isGuest: false,
        lastActiveAt: new Date(),
      },
    });

    return this.buildAuthResponse(
      updatedUser,
      Boolean(currentUser.bodyProfile),
    );
  }

  async login(dto: LoginDto) {
    const emailNormalized = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email: emailNormalized },
      include: { bodyProfile: true },
    });

    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Email atau password salah.');
    }

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Email atau password salah.');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastActiveAt: new Date() },
    });

    return this.buildAuthResponse(user, Boolean(user.bodyProfile));
  }

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { bodyProfile: true },
    });

    if (!user) {
      throw new UnauthorizedException('Pengguna tidak ditemukan.');
    }

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        isGuest: user.isGuest,
      },
      hasCompletedAssessment: Boolean(user.bodyProfile),
    };
  }
}