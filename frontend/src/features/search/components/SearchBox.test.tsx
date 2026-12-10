import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SearchBox } from "./SearchBox";

function setup(initialQuery = "") {
  const onSearch = vi.fn();
  const user = userEvent.setup();
  render(<SearchBox initialQuery={initialQuery} onSearch={onSearch} />);
  const input = screen.getByRole<HTMLInputElement>("searchbox", { name: "Search the small web" });
  return { onSearch, user, input };
}

describe("SearchBox", () => {
  it("searches for what was typed, trimmed", async () => {
    const { onSearch, user, input } = setup();
    await user.type(input, "  night ferry {Enter}");
    expect(onSearch).toHaveBeenCalledWith("night ferry");
  });

  it("does nothing for an empty search", async () => {
    const { onSearch, user, input } = setup();
    await user.type(input, "   {Enter}");
    expect(onSearch).not.toHaveBeenCalled();
  });

  it("shows the search on screen, and puts it back on Esc", async () => {
    const { user, input } = setup("tide");
    expect(input.value).toBe("tide");
    await user.clear(input);
    await user.type(input, "lam");
    await user.keyboard("{Escape}");
    expect(input.value).toBe("tide");
  });

  it("takes no more than the API accepts", () => {
    const { input } = setup();
    expect(input.maxLength).toBe(100);
  });
});
