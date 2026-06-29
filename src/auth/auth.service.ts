import { Injectable, UnauthorizedException, ConflictException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";
import * as bcrypt from "bcryptjs";
import * as crypto from "crypto";
import { UsersService } from "src/users/users.service";
import { EmailService } from "./email.service";
import type { RegisterDto } from "./dto/register.dto";
import type { Response } from "express";
import type { LoginDto } from "./dto/login.dto";
import type { User } from "src/db/schema";

@Injectable()
export class AuthService {
    constructor(
        private  usersService: UsersService,
        private emailService: EmailService,
        private jwtService: JwtService,
        private configService: ConfigService,
    ) {}

    async register( registerDto: RegisterDto, response: Response) {
        const existingUser = await this.usersService.findByEmail(registerDto.email);

        if (existingUser) {
            throw new ConflictException('An account with this email already exists');      
        }

        const passwordHash = await bcrypt.hash(registerDto.password, 10);
        const otp = crypto.randomInt(100000, 1000000).toString();
        const verificationToken = await bcrypt.hash(otp, 10);
        const verificationTokenExpiresAt = new Date(Date.now() + 10 * 60 * 1000);

        const newUser = await this.usersService.createUser({
            email: registerDto.email,
            name: registerDto.name,
            passwordHash,
            verificationToken,
            verificationTokenExpiresAt,
        });

        void this.emailService.sendVerificationEmail(newUser.email, otp);

        return {
            message: 'Registration successful. Please check your email for your verification code.',
            user: {
                id: newUser.id,
                name: newUser.name,
                email: newUser.email,
                role: newUser.role,
                isVerified: newUser.isVerified,
            }
        }
    }

    async verifyEmail(email: string, otp: string, response: Response) {
        const user = await this.usersService.findByEmail(email);

        if (!user || !user.verificationToken) {
            throw new UnauthorizedException('Invalid verification code');
        }

        if (user.isVerified) {
            throw new UnauthorizedException('Email already verified');
        }

        if (user.verificationTokenExpiresAt && user.verificationTokenExpiresAt < new Date()) {
            throw new UnauthorizedException('Verification code expired');
        }

        const otpMatch = await bcrypt.compare(otp, user.verificationToken);

        if (!otpMatch) {
            throw new UnauthorizedException('Invalid verification code');
        }
        
        await this.usersService.updateUser(user.id, { 
            isVerified: true, 
            verificationToken: null, 
            verificationTokenExpiresAt: null 
        });

        const tokens = await this.generateTokens(user);
        await this.saveRefreshToken(user.id, tokens.refreshToken);
        this.setRefreshTokenCookie(response, tokens.refreshToken);

        return {
            message: 'Email verified successfully',
            accessToken: tokens.accessToken,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                isVerified: user.isVerified,
            },
        }
    }

    async login(loginDto: LoginDto, response: Response) {
        const user = await this.usersService.findByEmail(loginDto.email);

        if (!user) {
            throw new UnauthorizedException('Invalid email or password');
        }

        const passwordMatch = await bcrypt.compare(loginDto.password, user.passwordHash);
        
        if (!passwordMatch) {
            throw new UnauthorizedException('Invalid email or password');
        }

        if (!user.isVerified) {
            throw new UnauthorizedException('Please verify your email before logging in');
        }
        
        const tokens = await this.generateTokens(user);
        await this.saveRefreshToken(user.id, tokens.refreshToken);
        this.setRefreshTokenCookie(response, tokens.refreshToken);

        return {
            message: 'Login successful',
            accessToken: tokens.accessToken,
            refreshToken: tokens.refreshToken,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                isVerified: user.isVerified,
            },
        }
    }

    async refresh(refreshToken: string, response: Response) {
        if (!refreshToken) {
            throw new UnauthorizedException('No refresh token provided');
        }
        
        let payload: { sub: string, email: string };
        try {
            payload = await this.jwtService.verifyAsync(refreshToken, {
                secret: this.configService.get('JWT_REFRESH_SECRET'),
            });
        } catch (error) {
            throw new UnauthorizedException('Invalid or expired refresh token');
        }

        const user = await this.usersService.findById(payload.sub);

        if (!user || !user.refreshTokenHash) {
            throw new UnauthorizedException('Invalid refresh token');
        }

        const refreshTokenMatch = await bcrypt.compare(refreshToken, user.refreshTokenHash);

        if (!refreshTokenMatch) {
            throw new UnauthorizedException('Invalid refresh token');
        }

        const tokens = await this.generateTokens(user);
        await this.saveRefreshToken(user.id, tokens.refreshToken);
        this.setRefreshTokenCookie(response, tokens.refreshToken);

        return {
            message: 'Token refreshed successfully',
            accessToken: tokens.accessToken,
            refreshToken: tokens.refreshToken,
        }
    }

    async logout(userId: string, response: Response) {
        await this.usersService.updateUser(userId, { refreshTokenHash: null });
        response.clearCookie('refresh_token');
        return {
            message: 'Successfully logged out',
        }
    }

    async forgotPassword(email: string) {
        const user = await this.usersService.findByEmail(email);

        if (user) {
            const otp = crypto.randomInt(100000, 1000000).toString();
            const resetToken = await bcrypt.hash(otp, 10);
            const resetTokenExpiresAt = new Date(Date.now() + 10 * 60 * 1000);

            await this.usersService.updateUser(user.id, {
                resetToken,
                resetTokenExpiresAt,
            });

            void this.emailService.sendResetPasswordEmail(user.email, otp);
        }

        return {
            message: 'If an account exists, a reset code has been sent',
        };
    }

    async resetPassword(email: string, otp: string, password: string) {
        const user = await this.usersService.findByEmail(email);

        if (!user || !user.resetToken) {
            throw new UnauthorizedException('Invalid reset code');
        }

        if (user.resetTokenExpiresAt && user.resetTokenExpiresAt < new Date()) {
            throw new UnauthorizedException('Reset code expired');
        }

        const otpMatch = await bcrypt.compare(otp, user.resetToken);

        if (!otpMatch) {
            throw new UnauthorizedException('Invalid reset code');
        }

        const passwordHash = await bcrypt.hash(password, 10);

        await this.usersService.updateUser(user.id, {
            passwordHash,
            resetToken: null,
            resetTokenExpiresAt: null,
            refreshTokenHash: null,
        });

        return {
            message: 'Password reset successfully',
        };
    }

    private async generateTokens(user: User) {
        const payload = { sub: user.id, email: user.email, role: user.role };

        const accessToken = await this.jwtService.signAsync(payload, {
            secret: this.configService.get('JWT_ACCESS_SECRET'),
            expiresIn: this.configService.get('JWT_ACCESS_EXPIRES_IN'),
        })

        const refreshToken = await this.jwtService.signAsync(payload, {
            secret: this.configService.get('JWT_REFRESH_SECRET'),
            expiresIn: this.configService.get('JWT_REFRESH_EXPIRES_IN'),
        })

        return { accessToken, refreshToken };
    }

    private async saveRefreshToken(userId: string, refreshToken: string) {
        const refreshTokenHash = await bcrypt.hash(refreshToken, 10);
        await this.usersService.updateUser(userId, { refreshTokenHash });
    }

    private setRefreshTokenCookie(response: Response, refreshToken: string) {
        response.cookie('refreshToken', refreshToken, {
            httpOnly: true,
            secure: this.configService.get('NODE_ENV') === 'production',
            sameSite: 'lax',
            maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        });
    }
}