import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "./App";

describe("App", () => {
  it("renders an accessible desktop application shell", () => {
    render(<App />);

    expect(
      screen.getByRole("application", { name: "Lionel Music" }),
    ).toBeInTheDocument();
  });
});
