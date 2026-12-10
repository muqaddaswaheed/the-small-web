import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { PersonNotFoundError } from '../../common/errors/app-errors.js';
import {
  toPersonResponse,
  type PersonResponse,
} from './dto/person.response.js';
import { Person, type PersonRecord } from './schemas/person.schema.js';

@Injectable()
export class PeopleService {
  constructor(
    @InjectModel(Person.name) private readonly people: Model<Person>,
  ) {}

  /** Everyone, sorted by name, for the "Who's browsing?" and author pickers. */
  async list(): Promise<PersonResponse[]> {
    const people = await this.people
      .find()
      .sort({ name: 1, _id: 1 })
      .lean<PersonRecord[]>()
      .exec();
    return people.map(toPersonResponse);
  }

  /** The person, or 404 `PERSON_NOT_FOUND`. `personId` must already be a valid ObjectId. */
  async getOrThrow(personId: string): Promise<PersonResponse> {
    const person = await this.people
      .findById(personId)
      .lean<PersonRecord>()
      .exec();
    if (!person) {
      throw new PersonNotFoundError(personId);
    }
    return toPersonResponse(person);
  }

  /** People by id, keyed by id, for showing author names next to sites. Unknown ids are left out. */
  async findByIds(
    ids: readonly string[],
  ): Promise<Map<string, PersonResponse>> {
    const unique = [...new Set(ids)];
    const people =
      unique.length === 0
        ? []
        : await this.people
            .find({ _id: { $in: unique } })
            .lean<PersonRecord[]>()
            .exec();
    return new Map(
      people.map((person) => [person._id.toString(), toPersonResponse(person)]),
    );
  }
}
