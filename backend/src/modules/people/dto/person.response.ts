import type { PersonRecord } from '../schemas/person.schema.js';

export interface PersonResponse {
  id: string;
  slug: string;
  name: string;
}

export function toPersonResponse(person: PersonRecord): PersonResponse {
  return { id: person._id.toString(), slug: person.slug, name: person.name };
}
