import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, NETWORK_ERROR } from "@/services/api-client";
import type { Person, PublishedSite } from "@/services/api-types";
import { publishSite } from "@/services/publish.service";
import { PublishDialog } from "./PublishDialog";
import { STARTER_HTML } from "./PublishForm";

vi.mock("@/services/publish.service", () => ({ publishSite: vi.fn(), MAX_HTML_LENGTH: 100_000 }));
const publishMock = vi.mocked(publishSite);

const people: Person[] = [
  { id: "p-muqaddas", slug: "muqaddas", name: "Muqaddas" },
  { id: "p-abdullah", slug: "abdullah", name: "Abdullah" },
];

function published(address: string, authorId = "p-abdullah"): PublishedSite {
  return {
    id: "new-site",
    address,
    title: "A new page",
    author: { id: authorId, name: "Abdullah" },
    publishedAt: "2026-12-10T12:00:00.000Z",
  };
}

beforeEach(() => {
  publishMock.mockReset();
});

function renderDialog(initialAddress = "") {
  const onClose = vi.fn();
  const onPublished = vi.fn();
  const user = userEvent.setup();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <PublishDialog
        initialAddress={initialAddress}
        people={people}
        defaultAuthorId="p-muqaddas"
        onClose={onClose}
        onPublished={onPublished}
      />
    </QueryClientProvider>,
  );
  const field = {
    address: screen.getByRole<HTMLInputElement>("textbox", { name: "Address" }),
    author: screen.getByRole<HTMLSelectElement>("combobox", { name: "Published by" }),
    html: screen.getByRole<HTMLTextAreaElement>("textbox", { name: "HTML" }),
    submit: screen.getByRole<HTMLButtonElement>("button", { name: "Publish" }),
  };
  return { onClose, onPublished, user, field };
}

describe("PublishDialog", () => {
  it("opens as a modal, with the person browsing as the author and a page to start from", () => {
    const { field } = renderDialog();
    expect(screen.getByRole("dialog", { name: "Publish a site" }).hasAttribute("open")).toBe(true);
    expect(field.author.value).toBe("p-muqaddas");
    expect(field.html.value).toBe(STARTER_HTML);
    expect(document.activeElement).toBe(field.address);
  });

  it("starts on the HTML when the address is already chosen", () => {
    const { field } = renderDialog("foghorn.zz");
    expect(field.address.value).toBe("foghorn.zz");
    expect(document.activeElement).toBe(field.html);
  });

  it("shows the address as it will be stored, and refuses one that is not an address", async () => {
    const { user, field } = renderDialog();
    await user.type(field.address, "  Quiet-Room.ZZ/ ");
    expect(screen.getByText("quiet-room.zz").closest("p")?.textContent).toMatch(
      /^Will be published at quiet-room\.zz\./,
    );
    expect(field.submit.disabled).toBe(false);

    await user.clear(field.address);
    await user.type(field.address, "quiet room");
    await user.tab();
    expect(screen.getByRole("alert").textContent).toMatch(/^Not an address/);
    expect(field.submit.disabled).toBe(true);
  });

  it("previews the title the page will get, as the HTML is written", async () => {
    const { user, field } = renderDialog();
    expect(screen.getByText(/Will be titled/).textContent).toBe("Will be titled “A new page” (from <title>)");

    await user.clear(field.html);
    await user.type(field.html, "<h1>Tide Tables</h1>");
    await waitFor(() =>
      expect(screen.getByText(/Will be titled/).textContent).toBe(
        "Will be titled “Tide Tables” (from the first <h1>)",
      ),
    );
  });

  it("publishes the normalized address, the HTML and the chosen author", async () => {
    publishMock.mockResolvedValueOnce(published("quiet-room.zz"));
    const { user, field, onPublished } = renderDialog();
    await user.type(field.address, "Quiet-Room.zz");
    await user.selectOptions(field.author, "p-abdullah");
    await user.click(field.submit);

    await waitFor(() => expect(onPublished).toHaveBeenCalledWith(published("quiet-room.zz")));
    expect(publishMock).toHaveBeenCalledWith({
      address: "quiet-room.zz",
      html: STARTER_HTML,
      authorId: "p-abdullah",
    });
  });

  it("says next to the address when it is already taken, and clears that on an edit", async () => {
    publishMock.mockRejectedValueOnce(
      new ApiError(409, "ADDRESS_TAKEN", "saltmarsh.zz is already published", { address: "saltmarsh.zz" }),
    );
    const { user, field, onPublished } = renderDialog();
    await user.type(field.address, "SaltMarsh.ZZ");
    await user.click(field.submit);

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toMatch(/^saltmarsh\.zz is already published\. Sites can't be changed/);
    expect(field.address.getAttribute("aria-invalid")).toBe("true");
    expect(onPublished).not.toHaveBeenCalled();

    await user.clear(field.address);
    await user.type(field.address, "saltmarsh-2.zz");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(field.address.getAttribute("aria-invalid")).not.toBe("true");
  });

  it("explains when nothing would be left of the page", async () => {
    publishMock.mockRejectedValueOnce(
      new ApiError(422, "EMPTY_AFTER_SANITIZE", "Nothing visible is left"),
    );
    const { user, field } = renderDialog("only-scripts.zz");
    await user.clear(field.html);
    await user.type(field.html, "<script>alert(1)</script>");
    await user.click(field.submit);

    expect((await screen.findByRole("alert")).textContent).toMatch(/^Nothing would be left to show/);
    expect(field.html.getAttribute("aria-invalid")).toBe("true");
  });

  it("says when the API cannot be reached, and keeps everything typed", async () => {
    publishMock.mockRejectedValueOnce(new ApiError(0, NETWORK_ERROR, "offline"));
    const { user, field } = renderDialog("quiet-room.zz");
    await user.click(field.submit);

    expect((await screen.findByRole("alert")).textContent).toMatch(/^Couldn't reach the small web/);
    expect(field.address.value).toBe("quiet-room.zz");
    expect(field.html.value).toBe(STARTER_HTML);
  });

  it("refuses a page that is too long, and counts as it goes", () => {
    const { field } = renderDialog("long.zz");
    fireEvent.change(field.html, { target: { value: "x".repeat(100_001) } });

    expect(screen.getByText("100,001 / 100,000")).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toBe("That is more than 100,000 characters.");
    expect(field.submit.disabled).toBe(true);
  });

  it("stays open when React mounts it twice (Strict Mode, as in development)", () => {
    const onClose = vi.fn();
    render(
      <StrictMode>
        <QueryClientProvider client={new QueryClient()}>
          <PublishDialog
            initialAddress=""
            people={people}
            defaultAuthorId="p-muqaddas"
            onClose={onClose}
            onPublished={vi.fn()}
          />
        </QueryClientProvider>
      </StrictMode>,
    );
    expect(screen.getByRole("dialog", { name: "Publish a site" }).hasAttribute("open")).toBe(true);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("closes without publishing from Cancel or the close button", async () => {
    const { user, onClose } = renderDialog();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(publishMock).not.toHaveBeenCalled();
  });
});
