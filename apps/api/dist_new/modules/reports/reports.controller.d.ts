import { PrismaService } from '../../prisma/prisma.service';
export declare class ReportsController {
    private prisma;
    constructor(prisma: PrismaService);
    dashboard(): Promise<{
        todayVehicles: number;
        openJobs: number;
        pendingQuotes: number;
        waitingApproval: number;
        readyForDelivery: number;
        lowStock: number;
        todaySales: number;
        monthSales: number;
        outstanding: number;
        pendingInsurance: number;
    }>;
    mechanicWorkload(): Promise<{
        user: {
            id: string;
            fullName: string;
            role: import(".prisma/client").$Enums.RoleName;
        } | undefined;
        activeJobs: number;
    }[]>;
}
