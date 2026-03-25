import { render, screen } from "@testing-library/react";
import App from "./App";

test("renders operator page title", () => {
  render(<App />);
  const title = screen.getByText(/Operator Event Logging/i);
  expect(title).toBeInTheDocument();
});
