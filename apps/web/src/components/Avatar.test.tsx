import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Avatar } from "./Avatar";

describe("Avatar", () => {
  it("affiche les initiales du nom", () => {
    render(<Avatar name="Mia Membre" />);
    expect(screen.getByLabelText("Mia Membre")).toHaveTextContent("MM");
  });

  it("affiche deux initiales au maximum", () => {
    render(<Avatar name="Alice Marie Dupont" />);
    expect(screen.getByLabelText("Alice Marie Dupont")).toHaveTextContent("AM");
  });

  it("utilise l'image fournie en priorité", () => {
    render(<Avatar name="Alice" url="https://example.com/avatar.png" />);
    const image = screen.getByAltText("Alice");
    expect(image).toHaveAttribute("src", "https://example.com/avatar.png");
  });
});
