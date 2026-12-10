import { useMutation } from "@tanstack/react-query";
import type { PublishSiteInput } from "@/services/api-types";
import { publishSite } from "@/services/publish.service";

/** Publishes one page. Not retried: a second attempt after a lost response would only answer 409. */
export function usePublish() {
  return useMutation({
    mutationFn: (input: PublishSiteInput) => publishSite(input),
    retry: false,
  });
}
