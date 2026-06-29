import { IsEmail, IsNotEmpty, IsString , MinLength} from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class RegisterDto {
    @ApiProperty({ description: 'Williams Folusho' })
    @IsString()
    @IsNotEmpty()
    name: string;

    @ApiProperty({ description: 'williams@example.com' })
    @IsEmail()
    @IsNotEmpty()
    email: string;

    @ApiProperty({ description: 'password123', minLength: 8 })
    @IsString()
    @IsNotEmpty()
    @MinLength(8)
    password: string;

}