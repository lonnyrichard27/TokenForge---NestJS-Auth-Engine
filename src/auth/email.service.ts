import { Injectable } from "@nestjs/common";
import { Resend } from "resend";
import { ConfigService } from "@nestjs/config";

@Injectable()
export class EmailService {
    private resend: Resend;

    constructor(private configService: ConfigService) {
        this.resend = new Resend(this.configService.get<string>('RESEND_API_KEY'));
    }

    async sendVerificationEmail(email: string, otp: string) {
        await this.resend.emails.send({
            from: 'onboarding@resend.dev',
            to: email,
            subject: 'Your verification code',
            html: `<p>Your email verification code is: <strong>${otp}</strong></p><p>This code expires in 10 minutes.</p>`,
        });
    }

    async sendResetPasswordEmail(email: string, otp: string) {
        await this.resend.emails.send({
            from: 'onboarding@resend.dev',
            to: email,
            subject: 'Your password reset code',
            html: `<p>Your password reset code is: <strong>${otp}</strong></p><p>This code expires in 10 minutes.</p>`,
        });
    }
}