import { Controller, Get, Param } from '@nestjs/common';
import { ParseAddressPipe } from '../../common/address/parse-address.pipe.js';
import type { SiteResponse } from './dto/site.response.js';
import { SitesService } from './sites.service.js';

@Controller('sites')
export class SitesController {
  constructor(private readonly sites: SitesService) {}

  /** 200 with the page, 404 `SITE_NOT_FOUND` for Nowhere, 400 `INVALID_ADDRESS` for "not an address". */
  @Get(':address')
  findOne(
    @Param('address', ParseAddressPipe) address: string,
  ): Promise<SiteResponse> {
    return this.sites.getByAddress(address);
  }
}
