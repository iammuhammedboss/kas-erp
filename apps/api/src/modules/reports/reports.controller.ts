import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Roles, STAFF_ROLES } from '../../common/decorators/roles.decorator';

// Dashboard numbers don't need sub-minute freshness and are hit by every
// logged-in user on every visit — a short shared cache avoids re-running the
// same 9-query fan-out back to back for no visible benefit.
const DASHBOARD_CACHE_MS = 30_000;

/** Dashboard cards from PRD § 23.1 */
@Controller('reports')
export class ReportsController {
  constructor(private prisma: PrismaService) {}

  private dashboardCache: { at: number; data: unknown } | null = null;

  @Roles(...STAFF_ROLES)
  @Get('dashboard')
  async dashboard() {
    if (this.dashboardCache && Date.now() - this.dashboardCache.at < DASHBOARD_CACHE_MS) {
      return this.dashboardCache.data;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

    const [
      todayVehicles,
      openJobs,
      pendingQuotes,
      waitingApproval,
      readyForDelivery,
      lowStock,
      todaySales,
      monthSales,
      pendingInsurance,
      outstandingAgg,
    ] = await Promise.all([
      this.prisma.jobCard.count({ where: { date: { gte: today } } }),
      this.prisma.jobCard.count({ where: { closedAt: null } }),
      this.prisma.quotation.count({ where: { status: 'PENDING' } }),
      this.prisma.quotation.count({ where: { status: { in: ['PENDING', 'DRAFT'] } } }),
      this.prisma.jobCard.count({ where: { status: { name: 'Ready for delivery' } } }),
      this.prisma.$queryRaw<{ count: bigint }[]>`SELECT COUNT(*)::int AS count FROM "Item" WHERE active = true AND "currentStock" <= "minStock"`,
      this.prisma.invoice.aggregate({ where: { date: { gte: today } }, _sum: { grandTotal: true } }),
      this.prisma.invoice.aggregate({ where: { date: { gte: monthStart } }, _sum: { grandTotal: true } }),
      this.prisma.insuranceClaim.count({ where: { approvalStatus: 'PENDING' } }),
      this.prisma.invoice.aggregate({
        where: { status: { in: ['OPEN', 'PARTIAL'] } },
        _sum: { grandTotal: true, paidTotal: true },
      }),
    ]);

    const outstanding =
      Number(outstandingAgg._sum.grandTotal ?? 0) - Number(outstandingAgg._sum.paidTotal ?? 0);

    const data = {
      todayVehicles,
      openJobs,
      pendingQuotes,
      waitingApproval,
      readyForDelivery,
      lowStock: Number((lowStock as any)?.[0]?.count ?? 0),
      todaySales: Number(todaySales._sum.grandTotal ?? 0),
      monthSales: Number(monthSales._sum.grandTotal ?? 0),
      outstanding,
      pendingInsurance,
    };
    this.dashboardCache = { at: Date.now(), data };
    return data;
  }

  @Roles(...STAFF_ROLES)
  @Get('mechanic-workload')
  async mechanicWorkload() {
    const rows = await this.prisma.jobCardAssignment.groupBy({
      by: ['userId'],
      where: { releasedAt: null },
      _count: { _all: true },
    });
    const users = await this.prisma.user.findMany({
      where: { id: { in: rows.map((r) => r.userId) } },
      select: { id: true, fullName: true, role: true },
    });
    return rows.map((r) => ({
      user: users.find((u) => u.id === r.userId),
      activeJobs: r._count._all,
    }));
  }
}
