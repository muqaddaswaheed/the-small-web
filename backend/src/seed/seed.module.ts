import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CoreModule } from '../config/core.module.js';
import { Person, PersonSchema } from '../modules/people/index.js';
import { Site, SiteSchema } from '../modules/sites/index.js';
import { Visit, VisitSchema } from '../modules/visits/index.js';
import { SeedService } from './seed.service.js';

/** The seed's own context: configuration, the database, and the three models. No HTTP. */
@Module({
  imports: [
    CoreModule,
    MongooseModule.forFeature([
      { name: Person.name, schema: PersonSchema },
      { name: Site.name, schema: SiteSchema },
      { name: Visit.name, schema: VisitSchema },
    ]),
  ],
  providers: [SeedService],
  exports: [SeedService],
})
export class SeedModule {}
