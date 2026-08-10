import { afterEach, describe, expect, it, vi } from "vitest";
import { getFirebaseClientConfig, isFirebaseConfigured } from "@/lib/firebase/config";

const ENV_KEYS = [
  "NEXT_PUBLIC_FIREBASE_API_KEY",
  "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN",
  "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
  "NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET",
  "NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID",
  "NEXT_PUBLIC_FIREBASE_APP_ID",
] as const;

function clearFirebaseEnv() {
  for (const key of ENV_KEYS) {
    vi.stubEnv(key, "");
  }
}

describe("Firebase client config", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("degrades to null instead of throwing when credentials are missing", () => {
    // SAMMY nunca debe crashear por falta de Firebase (sección 47 del
    // master doc: no bloquear la experiencia demo local).
    clearFirebaseEnv();

    expect(getFirebaseClientConfig()).toBeNull();
    expect(isFirebaseConfigured()).toBe(false);
  });

  it("returns a full config object once every required var is present", () => {
    vi.stubEnv("NEXT_PUBLIC_FIREBASE_API_KEY", "test-key");
    vi.stubEnv("NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN", "sammy.firebaseapp.com");
    vi.stubEnv("NEXT_PUBLIC_FIREBASE_PROJECT_ID", "sammy-app");
    vi.stubEnv("NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET", "sammy-app.appspot.com");
    vi.stubEnv("NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID", "123");
    vi.stubEnv("NEXT_PUBLIC_FIREBASE_APP_ID", "1:123:web:abc");

    expect(isFirebaseConfigured()).toBe(true);
    expect(getFirebaseClientConfig()).toMatchObject({ projectId: "sammy-app" });
  });
});
