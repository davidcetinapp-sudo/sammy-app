import { describe, expect, it } from "vitest";
import { computeFileHash } from "@/lib/storage/file-hash";

describe("computeFileHash", () => {
  it("computes a stable SHA-256 hex digest for identical content", async () => {
    const a = new File(["hola sammy"], "a.txt", { type: "text/plain" });
    const b = new File(["hola sammy"], "b.txt", { type: "text/plain" });

    const hashA = await computeFileHash(a);
    const hashB = await computeFileHash(b);

    expect(hashA).toBe(hashB);
    expect(hashA).toMatch(/^[0-9a-f]{64}$/);
  });

  it("produces different hashes for different content", async () => {
    const a = new File(["contenido uno"], "a.txt", { type: "text/plain" });
    const b = new File(["contenido dos"], "b.txt", { type: "text/plain" });

    expect(await computeFileHash(a)).not.toBe(await computeFileHash(b));
  });
});
