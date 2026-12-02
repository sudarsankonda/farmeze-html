import { beforeEach, describe, expect, it, vi } from "vitest";

const firebaseMocks = vi.hoisted(() => ({
  apps: [] as Array<{ name: string; options: { projectId: string } }>,
  getApps: vi.fn(),
  initializeApp: vi.fn(),
  getAuth: vi.fn(),
  setPersistence: vi.fn(),
  persistence: { name: "session" },
  app: { name: "[DEFAULT]", options: { projectId: "farm-project" } },
  auth: { currentUser: null },
}));

vi.mock("firebase/app", () => ({
  getApps: firebaseMocks.getApps,
  initializeApp: firebaseMocks.initializeApp,
}));

vi.mock("firebase/auth", () => ({
  browserSessionPersistence: firebaseMocks.persistence,
  getAuth: firebaseMocks.getAuth,
  setPersistence: firebaseMocks.setPersistence,
}));

describe("browser Firebase initialization", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    vi.stubEnv("VITE_FIREBASE_API_KEY", "public-key");
    vi.stubEnv("VITE_FIREBASE_AUTH_DOMAIN", "farm-project.firebaseapp.com");
    vi.stubEnv("VITE_FIREBASE_PROJECT_ID", "farm-project");
    vi.stubEnv("VITE_FIREBASE_APP_ID", "public-app-id");
    firebaseMocks.apps = [];
    firebaseMocks.getApps.mockReturnValue(firebaseMocks.apps);
    firebaseMocks.initializeApp.mockReturnValue(firebaseMocks.app);
    firebaseMocks.getAuth.mockReturnValue(firebaseMocks.auth);
    firebaseMocks.setPersistence.mockResolvedValue(undefined);
  });

  it("initializes once and uses session persistence", async () => {
    const { initializeFirebaseAuth } = await import("./firebase.client");

    await expect(initializeFirebaseAuth()).resolves.toBe(firebaseMocks.auth);
    await expect(initializeFirebaseAuth()).resolves.toBe(firebaseMocks.auth);
    expect(firebaseMocks.initializeApp).toHaveBeenCalledTimes(1);
    expect(firebaseMocks.setPersistence).toHaveBeenCalledWith(
      firebaseMocks.auth,
      firebaseMocks.persistence,
    );
  });

  it("does not initialize Firebase during server rendering", async () => {
    vi.stubGlobal("window", undefined);
    const { initializeFirebaseAuth } = await import("./firebase.client");

    await expect(initializeFirebaseAuth()).rejects.toThrow(
      "only available in a browser",
    );
    expect(firebaseMocks.initializeApp).not.toHaveBeenCalled();
  });

  it("fails visibly when required web configuration is missing", async () => {
    vi.stubEnv("VITE_FIREBASE_APP_ID", "");
    const { initializeFirebaseAuth } = await import("./firebase.client");

    await expect(initializeFirebaseAuth()).rejects.toThrow(
      "configuration is incomplete",
    );
    expect(firebaseMocks.initializeApp).not.toHaveBeenCalled();
  });
});
