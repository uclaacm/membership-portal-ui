import { render, screen, waitFor } from "@testing-library/react";
import { Provider, createStore } from "jotai";

import ProtectedRoute from "@/components/Internship/ProtectedRoute";
import { isAdminAtom, isOfficerAtom } from "@/lib/atoms";

// ProtectedRoute wraps the officer and admin internship pages. It must never render their
// content for someone without the role, and must send them to the right page instead.
const mockReplace = jest.fn();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace }),
}));

type Roles = { isAdmin?: boolean; isOfficer?: boolean };
type RequiredRole = "officer" | "admin";

function renderAs({ isAdmin = false, isOfficer = false }: Roles, requiredRole: RequiredRole) {
  const store = createStore();
  store.set(isAdminAtom, isAdmin);
  store.set(isOfficerAtom, isOfficer);
  return render(
    <Provider store={store}>
      <ProtectedRoute requiredRole={requiredRole}>
        <p>secret page</p>
      </ProtectedRoute>
    </Provider>,
  );
}

afterEach(() => mockReplace.mockReset());

describe("ProtectedRoute", () => {
  test.each<[string, RequiredRole, Roles]>([
    ["an officer", "officer", { isOfficer: true }],
    ["an admin", "officer", { isAdmin: true }],
    ["an admin", "admin", { isAdmin: true }],
  ])("shows the page to %s when the %s role is required", async (_who, requiredRole, roles) => {
    renderAs(roles, requiredRole);
    expect(await screen.findByText("secret page")).toBeTruthy();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  test("hides officer pages from a member and sends them to /internship", async () => {
    renderAs({}, "officer");
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/internship"));
    expect(screen.queryByText("secret page")).toBeNull();
  });

  test("hides admin pages from an officer and sends them to the officer dashboard", async () => {
    renderAs({ isOfficer: true }, "admin");
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/internship/officer"));
    expect(screen.queryByText("secret page")).toBeNull();
  });

  test("hides admin pages from a member and sends them to /internship", async () => {
    renderAs({}, "admin");
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/internship"));
    expect(screen.queryByText("secret page")).toBeNull();
  });
});
