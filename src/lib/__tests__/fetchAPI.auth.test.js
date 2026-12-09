/**
 * Failed login/signup returns 401. fetchAPI must surface that error and
 * must not treat it as an expired session (no redirect, no refresh, no logout).
 */

import { jest, describe, test, expect, beforeAll, beforeEach } from "@jest/globals";
import { loginUser, registerUser, fetchAPI, clearAuthStorage } from "../api.js";

const store = {};
const localStorageMock = {
  getItem: (key) => (Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null),
  setItem: (key, value) => {
    store[key] = String(value);
  },
  removeItem: (key) => {
    delete store[key];
  },
  clear: () => {
    Object.keys(store).forEach((key) => delete store[key]);
  }
};

function jsonResponse(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 401 ? "Unauthorized" : "Error",
    json: async () => body
  };
}

describe("fetchAPI session handling for auth vs API 401s", () => {
  beforeAll(() => {
    global.Event = class Event {
      constructor(type) {
        this.type = type;
      }
    };
    global.localStorage = localStorageMock;
    global.window = {
      localStorage: localStorageMock,
      location: { href: "http://localhost/login" },
      dispatchEvent: jest.fn(),
    };
  });

  beforeEach(() => {
    localStorageMock.clear();
    global.window.location.href = "http://localhost/login";
    global.window.dispatchEvent.mockClear();
    global.fetch = jest.fn();
  });

  test("login with bad credentials throws the API message and does not redirect", async () => {
    global.fetch.mockResolvedValue(
      jsonResponse(401, {
        status: 401,
        error: "Unauthorized",
        message: "Invalid username/email or password"
      })
    );

    await expect(
      loginUser({ usernameOrEmail: "nobody@example.com", password: "wrong" })
    ).rejects.toThrow("Invalid username/email or password");

    expect(global.window.location.href).toBe("http://localhost/login");
    expect(global.window.dispatchEvent).not.toHaveBeenCalled();
    expect(localStorageMock.getItem("eventra_token")).toBeNull();
    expect(localStorageMock.getItem("eventra_refresh_token")).toBeNull();

    const requested = global.fetch.mock.calls.map(([url]) => String(url));
    expect(requested).toEqual([
      expect.stringMatching(/\/api\/auth\/login$/)
    ]);
    expect(requested.some((url) => url.includes("/api/auth/refresh"))).toBe(false);
  });

  test("failed login does not silently refresh a leftover session", async () => {
    localStorageMock.setItem("eventra_refresh_token", "stale-refresh");
    localStorageMock.setItem("eventra_token", "stale-access");

    global.fetch.mockResolvedValue(
      jsonResponse(401, {
        status: 401,
        message: "Invalid username/email or password"
      })
    );

    await expect(
      loginUser({ usernameOrEmail: "nobody@example.com", password: "wrong" })
    ).rejects.toThrow("Invalid username/email or password");

    expect(global.window.location.href).toBe("http://localhost/login");
    expect(global.fetch.mock.calls.map(([url]) => String(url))).toEqual([
      expect.stringMatching(/\/api\/auth\/login$/)
    ]);
    // Leftover tokens are left alone; a failed password attempt is not a logout.
    expect(localStorageMock.getItem("eventra_refresh_token")).toBe("stale-refresh");
  });

  test("signup 401 is returned as an error, not a session-expired redirect", async () => {
    global.fetch.mockResolvedValue(
      jsonResponse(401, { status: 401, message: "Email already registered" })
    );

    await expect(
      registerUser({
        firstName: "Ada",
        lastName: "Lovelace",
        email: "ada@example.com",
        password: "abcdefgh"
      })
    ).rejects.toThrow("Email already registered");

    expect(global.window.location.href).toBe("http://localhost/login");
    expect(global.window.dispatchEvent).not.toHaveBeenCalled();
  });

  test("401 on a protected API still expires the session", async () => {
    localStorageMock.setItem("eventra_token", "expired-access");

    global.fetch.mockResolvedValue(jsonResponse(401, { message: "Token expired" }));

    await expect(fetchAPI("/api/events")).rejects.toThrow("Session expired. Please log in again.");

    expect(global.window.location.href).toBe("/login?reason=session_expired");
    expect(global.window.dispatchEvent).toHaveBeenCalled();
    expect(localStorageMock.getItem("eventra_token")).toBeNull();
    expect(localStorageMock.getItem("eventra_user")).toBeNull();
    expect(localStorageMock.getItem("eventra_refresh_token")).toBeNull();
  });

  test("clearAuthStorage still removes the refresh token", () => {
    localStorageMock.setItem("eventra_token", "a");
    localStorageMock.setItem("eventra_user", "{}");
    localStorageMock.setItem("eventra_refresh_token", "r");
    clearAuthStorage();
    expect(localStorageMock.getItem("eventra_token")).toBeNull();
    expect(localStorageMock.getItem("eventra_user")).toBeNull();
    expect(localStorageMock.getItem("eventra_refresh_token")).toBeNull();
  });
});
