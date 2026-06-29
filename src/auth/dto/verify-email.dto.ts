import { IsEmail, IsNotEmpty, IsString, Length } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class VerifyEmailDto {
    @ApiProperty({ description: 'williams@example.com' })
    @IsEmail()
    @IsNotEmpty()
    email: string;

    @ApiProperty({ description: '123456', minLength: 6, maxLength: 6 })
    @IsString()
    @IsNotEmpty()
    @Length(6, 6)
    otp: string;
}
