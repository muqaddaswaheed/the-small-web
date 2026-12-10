import { Body, Controller, Post } from '@nestjs/common';
import {
  publishSiteSchema,
  type PublishSiteInput,
} from './dto/publish-site.schema.js';
import type { PublishedSiteResponse } from './dto/published-site.response.js';
import { PublishService } from './publish.service.js';

@Controller('sites')
export class PublishController {
  constructor(private readonly publishing: PublishService) {}

  /** 201 created; 409 `ADDRESS_TAKEN`; 404 `PERSON_NOT_FOUND`; 422 `EMPTY_AFTER_SANITIZE`. */
  @Post()
  publish(
    @Body({ schema: publishSiteSchema }) body: PublishSiteInput,
  ): Promise<PublishedSiteResponse> {
    return this.publishing.publish(body);
  }
}
