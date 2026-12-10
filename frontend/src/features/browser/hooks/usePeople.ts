import { useQuery } from "@tanstack/react-query";
import type { Person } from "@/services/api-types";
import { listPeople } from "@/services/people.service";

export function usePeople() {
  return useQuery({
    queryKey: ["people"],
    queryFn: ({ signal }) => listPeople(signal),
    staleTime: 5 * 60_000,
  });
}

/** The person with this id, once the people list has loaded. */
export function usePerson(personId: string | null): Person | undefined {
  const { data } = usePeople();
  return personId === null ? undefined : data?.find((person) => person.id === personId);
}
