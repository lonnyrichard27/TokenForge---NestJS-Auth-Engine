import { Controller, Post, Body, Res, Get, Req, HttpCode, HttpStatus } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { AuthService } from "./auth.service";
import { RegisterDto } from "./dto/register.dto";
import { LoginDto } from "./dto/login.dto";
import { VerifyEmailDto } from "./dto/verify-email.dto";
import { ForgotPasswordDto } from "./dto/forgot-password.dto";
import { ResetPasswordDto } from "./dto/reset-password.dto";
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from "@nestjs/swagger";
import { Public } from "src/common/decorators/public.decorator";
import { CurrentUser } from "src/common/decorators/current-user.decorator";
import type { Request, Response } from "express";
import type { User } from "src/db/schema";

@ApiTags('auth')
@Controller('auth')
export class AuthController {
    constructor(private authService: AuthService) {}

    // register
    @Public()
    @Post('register')
    @ApiOperation({ summary: 'Register a new user' })
    async register(@Body() registerDto: RegisterDto, @Res({ passthrough: true }) response: Response) {
        return this.authService.register(registerDto, response);
    }

    // verify email
    @Public()
    @Post('verify-email')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Verify email with OTP' })
    async verifyEmail(@Body() verifyEmailDto: VerifyEmailDto, @Res({ passthrough: true }) response: Response) {
        return this.authService.verifyEmail(verifyEmailDto.email, verifyEmailDto.otp, response);
    }

    // login
    @Public()
    @Post('login')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Login a user' })
    async login(@Body() loginDto: LoginDto, @Res({ passthrough: true }) response: Response) {
        return this.authService.login(loginDto, response);
    }

    // refresh token
    @Public()
    @Post('refresh')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Refresh token' })
    async refresh(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
        const refreshToken = request.cookies?.refreshToken;
        return this.authService.refresh(refreshToken, response);
    }

    // forgot password
    @Public()
    @Throttle({ default: { limit: 3, ttl: 60000 } })
    @Post('forgot-password')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Request password reset OTP' })
    @ApiResponse({ status: 200, description: 'Reset code sent if account exists' })
    @ApiResponse({ status: 429, description: 'Too many requests' })
    async forgotPassword(@Body() forgotPasswordDto: ForgotPasswordDto) {
        return this.authService.forgotPassword(forgotPasswordDto.email);
    }

    // reset password
    @Public()
    @Throttle({ default: { limit: 5, ttl: 60000 } })
    @Post('reset-password')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Reset password with OTP' })
    @ApiResponse({ status: 200, description: 'Password reset successfully' })
    @ApiResponse({ status: 401, description: 'Invalid or expired reset code' })
    @ApiResponse({ status: 429, description: 'Too many requests' })
    async resetPassword(@Body() resetPasswordDto: ResetPasswordDto) {
        return this.authService.resetPassword(
            resetPasswordDto.email,
            resetPasswordDto.otp,
            resetPasswordDto.password,
        );
    }

    // logout
    @Post('logout')
    @HttpCode(HttpStatus.OK)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Logout a user' })
    async logout(@CurrentUser() user: User, @Res({ passthrough: true }) response: Response) {
        return this.authService.logout(user.id, response);
    }

    // get current user
    @Get('me')
    @HttpCode(HttpStatus.OK)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Get current user' })
    async getCurrentUser(@CurrentUser() user: User) {
        return {
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                isVerified: user.isVerified,
            },
        }
    }
}