import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../prisma/prisma.service';
import { RoleName } from '@prisma/client';
export declare class AuthService {
    private prisma;
    private jwt;
    constructor(prisma: PrismaService, jwt: JwtService);
    login(email: string, password: string): Promise<{
        token: string;
        user: {
            id: string;
            email: string;
            fullName: string;
            role: import(".prisma/client").$Enums.RoleName;
            customerId: string | null;
        };
    }>;
    createUser(input: {
        email: string;
        password: string;
        fullName: string;
        role: RoleName;
        phone?: string;
        customerId?: string | null;
    }): Promise<{
        id: string;
        email: string;
        fullName: string;
        role: import(".prisma/client").$Enums.RoleName;
        active: boolean;
    }>;
    changePassword(userId: string, current: string, next: string): Promise<{
        ok: boolean;
    }>;
}
