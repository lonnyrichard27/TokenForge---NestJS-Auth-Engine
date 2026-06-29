import { IsNotEmpty, IsOptional, IsString } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class CreateTaskDto {
    @ApiProperty({ example: 'Go to the gym' })
    @IsNotEmpty()
    @IsString()
    title: string;

    @ApiProperty({ example: 'Go to the gym and lift weights', required: false })
    @IsOptional()
    @IsString()
    description: string;
}