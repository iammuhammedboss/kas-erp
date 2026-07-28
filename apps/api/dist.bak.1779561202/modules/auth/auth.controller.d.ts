import { RoleName } from '@prisma/client';
import { AuthService } from './auth.service';
import { RequestUser } from '../../common/decorators/current-user.decorator';
declare class LoginDto {
    email: string;
    password: string;
}
declare class CreateUserDto {
    email: string;
    password: string;
    fullName: string;
    role: RoleName;
    phone?: string;
    customerId?: string;
}
declare class ChangePasswordDto {
    currentPassword: string;
    newPassword: string;
}
export declare class AuthController {
    private auth;
    constructor(auth: AuthService);
    login(dto: LoginDto): Promise<{
        token: string;
        user: {
            id: string;
            email: string;
            fullName: string;
            role: import(".prisma/client").$Enums.RoleName;
            customerId: string | null;
        };
    }>;
    me(user: RequestUser): RequestUser;
    create(dto: CreateUserDto): Promise<{
        id: string;
        email: string;
        fullName: string;
        role: import(".prisma/client").$Enums.RoleName;
        active: boolean;
    }>;
    change(user: RequestUser, dto: ChangePasswordDto): Promise<{
        ok: boolean;
    }>;
}
export {};
