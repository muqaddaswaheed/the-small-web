import { ApiError, NETWORK_ERROR } from "@/services/api-client";

export interface PublishErrors {
  address?: string;
  author?: string;
  html?: string;
  /** Anything not about one field. */
  form?: string;
}

/** Puts what the API said next to the field it is about. */
export function publishErrors(error: unknown, address: string): PublishErrors {
  if (!(error instanceof ApiError)) {
    return { form: "Something went wrong while publishing. Try again." };
  }
  switch (error.code) {
    case "ADDRESS_TAKEN":
      return {
        address: `${address} is already published. Sites can't be changed once published, so choose another address.`,
      };
    case "INVALID_ADDRESS":
      return { address: error.message };
    case "PERSON_NOT_FOUND":
      return { author: "That person no longer exists. Choose someone else." };
    case "EMPTY_AFTER_SANITIZE":
      return {
        html: "Nothing would be left to show: scripts, forms and embedded content are removed. Add some text or an image.",
      };
    case "HTML_TOO_LARGE":
      return { html: error.message };
    case NETWORK_ERROR:
      return { form: "Couldn't reach the small web. Check that the API is running, then try again." };
    default:
      return { form: error.message };
  }
}
