// @vitest-environment happy-dom
import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/i18n";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import en from "../../../locales/en.json";
import { readSearch } from "./search";
import { SearchForm } from "./search-form";

const texts = en.company.search;

const show = (address = "") => {
  const onSearch = vi.fn<(search: URLSearchParams) => void>();
  render(
    <MantineProvider env="test">
      <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
        <SearchForm asked={readSearch(new URLSearchParams(address))} busy={false} onSearch={onSearch} />
      </I18nProvider>
    </MantineProvider>,
  );
  return onSearch;
};
const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label);
const least = (skill: string) => screen.getByRole<HTMLInputElement>("combobox", { name: `Least level of ${skill}` });
const submit = () => fireEvent.submit(document.querySelector("form")!);
const more = () => document.querySelector("[aria-expanded][aria-controls]")!;

afterEach(cleanup);

describe("SearchForm", () => {
  it("starts with the search of the address and asks for all of it again", async () => {
    const address = "skill=Go&skill=C%2B%2B&title=Backend&language=English&level=B2";
    const onSearch = show(address);
    expect(field(texts.skills).value).toBe("Go, C++");
    expect(field(texts.title).value).toBe("Backend");
    submit();
    await waitFor(() => expect(onSearch).toHaveBeenCalled());
    expect(onSearch.mock.calls[0]![0].toString()).toBe(address);
  });

  it("asks for the level of a skill, and drops it with the skill", async () => {
    const onSearch = show("skill=Node.js&skill=Go&least=4%3ANode.js&least=2%3AGo");
    expect(least("Node.js").value).toBe("At least: Advanced");
    fireEvent.change(field(texts.skills), { target: { value: "Node.js, Rust" } });
    expect(least("Rust").value).toBe("");
    submit();
    await waitFor(() => expect(onSearch).toHaveBeenCalled());
    expect(readSearch(onSearch.mock.calls[0]![0])).toMatchObject({ skills: ["Node.js", "Rust"], levels: { "Node.js": 4 } });
  });

  it("opens the other conditions when one is asked for, and counts them when they are hidden", () => {
    show("skill=Go&title=Backend&text=bank");
    expect(more().getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(more());
    expect(more().textContent).toBe("More conditions (2)");
  });

  it("hides the other conditions when only technologies are asked for", () => {
    show("skill=Go");
    expect(more().getAttribute("aria-expanded")).toBe("false");
    expect(more().textContent).toBe(texts.more);
  });

  it.each([
    ["nothing", " , ", texts.empty],
    ["too many technologies", "a,b,c,d,e,f,g,h,i,j,k", "No more than 10 technologies at once."],
  ])("does not search for %s", async (_, typed, problem) => {
    const onSearch = show();
    fireEvent.change(field(texts.skills), { target: { value: typed } });
    submit();
    expect(await screen.findByText(problem)).toBeTruthy();
    expect(onSearch).not.toHaveBeenCalled();
  });
});
