import { HealthModule } from './health/index.js';
import { PeopleModule } from './people/index.js';
import { PublishModule } from './publish/index.js';
import { SearchModule } from './search/index.js';
import { SitesModule } from './sites/index.js';
import { VisitsModule } from './visits/index.js';

/**
 * Every HTTP feature of the API. AppModule spreads this list into its
 * imports, so adding a feature means one folder and one line here.
 */
export const FEATURE_MODULES = [
  HealthModule,
  PeopleModule,
  SitesModule,
  VisitsModule,
  SearchModule,
  PublishModule,
];
