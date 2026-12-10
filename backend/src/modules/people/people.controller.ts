import { Controller, Get } from '@nestjs/common';
import type { PersonResponse } from './dto/person.response.js';
import { PeopleService } from './people.service.js';

@Controller('people')
export class PeopleController {
  constructor(private readonly people: PeopleService) {}

  @Get()
  list(): Promise<PersonResponse[]> {
    return this.people.list();
  }
}
