import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ParseObjectIdPipe } from '../../common/object-id/parse-object-id.pipe.js';
import {
  listVisitsSchema,
  type ListVisitsQuery,
} from './dto/list-visits.schema.js';
import {
  recordVisitSchema,
  type RecordVisitInput,
} from './dto/record-visit.schema.js';
import type { VisitPage, VisitResponse } from './dto/visit.response.js';
import { VisitsService } from './visits.service.js';

/** A person's visits: recording them, and reading them back as history. */
@Controller('people/:personId/visits')
export class VisitsController {
  constructor(private readonly visits: VisitsService) {}

  @Post()
  record(
    @Param('personId', ParseObjectIdPipe) personId: string,
    @Body({ schema: recordVisitSchema }) body: RecordVisitInput,
  ): Promise<VisitResponse> {
    return this.visits.record(personId, body);
  }

  @Get()
  list(
    @Param('personId', ParseObjectIdPipe) personId: string,
    @Query({ schema: listVisitsSchema }) query: ListVisitsQuery,
  ): Promise<VisitPage> {
    return this.visits.list(personId, query);
  }
}
