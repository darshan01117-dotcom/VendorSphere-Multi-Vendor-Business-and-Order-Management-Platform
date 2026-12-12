import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import api from "../services/api.js";
import { categoryService } from "../services/category.service.js";
import StatusBadge from "../components/common/StatusBadge.jsx";
import EmptyState from "../components/common/EmptyState.jsx";
import ErrorState from "../components/common/ErrorState.jsx";
import ProductImage from "../components/common/ProductImage.jsx";

describe("Frontend Common UI Components", () => {
  it("renders StatusBadge with status text", () => {
    render(<StatusBadge status="Approved" />);
    expect(screen.getByText("Approved")).toBeInTheDocument();
  });

  it("renders EmptyState title and description", () => {
    render(<EmptyState title="No orders yet" description="Place your first order." />);
    expect(screen.getByText("No orders yet")).toBeInTheDocument();
    expect(screen.getByText("Place your first order.")).toBeInTheDocument();
  });

  it("renders ErrorState message", () => {
    render(<ErrorState title="Load Failed" message="Unable to reach server." />);
    expect(screen.getByText("Load Failed")).toBeInTheDocument();
    expect(screen.getByText("Unable to reach server.")).toBeInTheDocument();
  });

  it("switches ProductImage to fallback SVG when image fails to load", () => {
    render(<ProductImage src="/images/products/missing.jpg" alt="Test Product" />);
    const img = screen.getByAltText("Test Product");
    fireEvent.error(img);
    expect(img.getAttribute("src")).toContain("product-fallback.svg");
  });

  it("categoryService.getCategories passes params and AbortSignal cleanly", async () => {
    const spy = vi.spyOn(api, "get").mockResolvedValueOnce({ data: { success: true, data: { categories: [] } } });
    const controller = new AbortController();

    await categoryService.getCategories({ isActive: "true", limit: 12 }, controller.signal);
    expect(spy).toHaveBeenCalledWith("/categories", {
      params: { isActive: "true", limit: 12 },
      signal: controller.signal,
    });

    spy.mockResolvedValueOnce({ data: { success: true, data: { categories: [] } } });
    await categoryService.getCategories(controller.signal);
    expect(spy).toHaveBeenCalledWith("/categories", {
      params: {},
      signal: controller.signal,
    });

    spy.mockRestore();
  });
});
