import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsObject,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { RoleName } from '@prisma/client';
import { Roles, STAFF_ROLES } from '../../common/decorators/roles.decorator';
import { CurrentUser, RequestUser } from '../../common/decorators/current-user.decorator';
import { LineItemDto } from '../../common/dtos/line-item.dto';
import { InsuranceInputDto } from '../../common/dtos/insurance-input.dto';
import { JobCardsService } from './job-cards.service';
import { renderJobCardPdfHtml } from './job-card.html-pdf';
import { SettingsService } from '../settings/settings.service';

class TaskInputDto {
  @IsString() name!: string;
}

class CreateJobCardDto {
  @IsString() customerId!: string;
  @IsString() vehicleId!: string;
  @IsOptional() @IsString() insuranceClaimId?: string;
  @IsOptional() @ValidateNested() @Type(() => InsuranceInputDto) insurance?: InsuranceInputDto;
  @IsOptional() @IsString() sourceQuotationId?: string;
  @IsOptional() @IsObject() receptionChecklist?: Record<string, boolean>;
  @IsOptional() @IsString() jobType?: string;
  @IsOptional() @IsString() customerComplaint?: string;
  @IsOptional() @IsString() serviceAdvisorNotes?: string;
  @IsOptional() @IsString() internalRemarks?: string;
  @IsOptional() @IsDateString() date?: string;
  @IsOptional() @IsDateString() receivedDate?: string;
  @IsOptional() @IsDateString() expectedDelivery?: string;
  @IsOptional() @IsString() priorityId?: string;
  @IsOptional() @IsString() statusId?: string;

  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => LineItemDto)
  items?: LineItemDto[];

  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => TaskInputDto)
  tasks?: TaskInputDto[];
}

class UpdateJobCardDto {
  @IsOptional() @IsString() customerId?: string;
  @IsOptional() @IsString() vehicleId?: string;
  @IsOptional() @IsString() insuranceClaimId?: string;
  @IsOptional() @ValidateNested() @Type(() => InsuranceInputDto) insurance?: InsuranceInputDto;
  @IsOptional() @IsObject() receptionChecklist?: Record<string, boolean>;
  @IsOptional() @IsString() jobType?: string;
  @IsOptional() @IsString() customerComplaint?: string;
  @IsOptional() @IsString() serviceAdvisorNotes?: string;
  @IsOptional() @IsString() internalRemarks?: string;
  @IsOptional() @IsDateString() date?: string;
  @IsOptional() @IsDateString() receivedDate?: string;
  @IsOptional() @IsDateString() expectedDelivery?: string;
  @IsOptional() @IsString() priorityId?: string;
  @IsOptional() @IsString() statusId?: string;
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => LineItemDto)
  items?: LineItemDto[];
}

class StatusDto {
  @IsString() statusId!: string;
}

class AssignDto {
  @IsString() userId!: string;
  @IsOptional() @IsString() departmentId?: string;
}

class TasksAddDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => TaskInputDto)
  tasks!: TaskInputDto[];
}

class TaskToggleDto {
  @IsBoolean() done!: boolean;
}

@Controller('job-cards')
export class JobCardsController {
  constructor(
    private svc: JobCardsService,
    private settings: SettingsService,
  ) {}

  @Roles(...STAFF_ROLES)
  @Get()
  list(
    @Query('q') q?: string,
    @Query('statusId') statusId?: string,
    @Query('mechanicId') mechanicId?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.svc.list({
      q,
      statusId,
      mechanicId,
      page: page ? +page : undefined,
      pageSize: pageSize ? +pageSize : undefined,
    });
  }

  @Roles(...STAFF_ROLES)
  @Get('statuses')
  statuses() {
    return this.svc.listStatuses();
  }

  @Roles(...STAFF_ROLES)
  @Get('priorities')
  priorities() {
    return this.svc.listPriorities();
  }

  @Roles(...STAFF_ROLES)
  @Get(':id')
  one(@Param('id') id: string) {
    return this.svc.findOne(id);
  }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.SERVICE_ADVISOR)
  @Post()
  create(@Body() body: CreateJobCardDto) {
    return this.svc.create(body);
  }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.SERVICE_ADVISOR)
  @Put(':id')
  update(@Param('id') id: string, @Body() body: UpdateJobCardDto) {
    return this.svc.update(id, body);
  }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.SERVICE_ADVISOR)
  @Post('from-quotation/:quotationId')
  fromQuotation(@Param('quotationId') id: string) {
    return this.svc.fromQuotation(id);
  }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.SERVICE_ADVISOR)
  @Post(':id/duplicate')
  dup(@Param('id') id: string) {
    return this.svc.duplicate(id);
  }

  @Roles(RoleName.ADMIN, RoleName.MANAGER)
  @Delete(':id')
  @HttpCode(204)
  async remove(@Param('id') id: string) {
    await this.svc.delete(id);
  }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.SERVICE_ADVISOR, RoleName.MECHANIC)
  @Post(':id/status')
  setStatus(@Param('id') id: string, @Body() body: StatusDto) {
    return this.svc.setStatus(id, body.statusId);
  }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.SERVICE_ADVISOR)
  @Post(':id/assign')
  assign(@Param('id') id: string, @Body() body: AssignDto) {
    return this.svc.assignMechanic(id, body.userId, body.departmentId);
  }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.SERVICE_ADVISOR)
  @Post('assignments/:assignmentId/release')
  release(@Param('assignmentId') id: string) {
    return this.svc.releaseAssignment(id);
  }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.SERVICE_ADVISOR, RoleName.MECHANIC)
  @Put(':id/tasks/:taskId')
  toggleTask(
    @Param('id') id: string,
    @Param('taskId') taskId: string,
    @Body() body: TaskToggleDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.svc.toggleTask(id, taskId, body.done, user.id);
  }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.SERVICE_ADVISOR)
  @Post(':id/tasks')
  addTasks(@Param('id') id: string, @Body() body: TasksAddDto) {
    return this.svc.addTasks(id, body.tasks);
  }

  @Roles(RoleName.ADMIN, RoleName.MANAGER, RoleName.SERVICE_ADVISOR)
  @Post(':id/close')
  close(@Param('id') id: string) {
    return this.svc.close(id);
  }

  @Roles(
    RoleName.ADMIN,
    RoleName.MANAGER,
    RoleName.ACCOUNTANT,
    RoleName.SERVICE_ADVISOR,
    RoleName.MECHANIC,
  )
  @Get(':id/pdf')
  async pdf(@Param('id') id: string, @Res() res: Response) {
    const jc = await this.svc.findOne(id);
    const company = await this.settings.get<any>('company', {});
    const pdf = await renderJobCardPdfHtml(jc as any, company ?? {});
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${jc.number}.pdf"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Length', String(pdf.length));
    res.end(pdf);
  }
}
