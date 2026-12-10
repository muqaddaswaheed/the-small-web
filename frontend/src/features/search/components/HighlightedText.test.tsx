import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HighlightedText, splitByRanges } from "./HighlightedText";

describe("splitByRanges", () => {
  it("splits text into marked and unmarked parts, in order", () => {
    expect(splitByRanges("low tide, high tide", [[15, 19], [4, 8]])).toEqual([
      { text: "low ", marked: false },
      { text: "tide", marked: true },
      { text: ", high ", marked: false },
      { text: "tide", marked: true },
    ]);
  });

  it("ignores ranges that are empty, overlapping or out of bounds", () => {
    expect(
      splitByRanges("lamp light", [
        [0, 4],
        [2, 6],
        [5, 5],
        [8, 40],
        [-1, 2],
      ]),
    ).toEqual([
      { text: "lamp", marked: true },
      { text: " light", marked: false },
    ]);
  });
});

describe("HighlightedText", () => {
  it("marks the ranges and shows everything else as plain text, markup included", () => {
    const { container } = render(
      <p>
        <HighlightedText text={'<img src=x onerror="alert(1)"> lamp'} ranges={[[31, 35]]} />
      </p>,
    );
    expect(container.querySelector("img")).toBeNull();
    expect(container.textContent).toBe('<img src=x onerror="alert(1)"> lamp');
    expect([...container.querySelectorAll("mark")].map((mark) => mark.textContent)).toEqual(["lamp"]);
  });
});
