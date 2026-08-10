import { afterEach, describe, expect, it, vi } from "vitest";
import { mockCryDetectionProvider } from "@/lib/cry-detection/mock-provider";

function fakeStream(): MediaStream {
  const track = { stop: vi.fn() } as unknown as MediaStreamTrack;
  return { getTracks: () => [track] } as unknown as MediaStream;
}

describe("mockCryDetectionProvider", () => {
  afterEach(() => {
    mockCryDetectionProvider.stop();
    vi.unstubAllGlobals();
  });

  it("is unsupported when the browser has no mediaDevices.getUserMedia", () => {
    vi.stubGlobal("navigator", {});
    expect(mockCryDetectionProvider.isSupported()).toBe(false);
  });

  it("requests real microphone permission and becomes 'listening' once granted", async () => {
    const getUserMedia = vi.fn().mockResolvedValue(fakeStream());
    vi.stubGlobal("navigator", { mediaDevices: { getUserMedia } });

    expect(mockCryDetectionProvider.isListening()).toBe(false);
    await mockCryDetectionProvider.start(() => {});

    expect(getUserMedia).toHaveBeenCalledWith({ audio: true });
    expect(mockCryDetectionProvider.isListening()).toBe(true);
  });

  it("never fires a detection on its own — only via simulateDetection (no real analysis)", async () => {
    const getUserMedia = vi.fn().mockResolvedValue(fakeStream());
    vi.stubGlobal("navigator", { mediaDevices: { getUserMedia } });

    const onDetection = vi.fn();
    await mockCryDetectionProvider.start(onDetection);
    expect(onDetection).not.toHaveBeenCalled();

    mockCryDetectionProvider.simulateDetection(0.8);
    expect(onDetection).toHaveBeenCalledWith(
      expect.objectContaining({ confidence: 0.8 }),
    );
  });

  it("stop() releases the tracks and clears the listener", async () => {
    const track = { stop: vi.fn() } as unknown as MediaStreamTrack;
    const stream = { getTracks: () => [track] } as unknown as MediaStream;
    const getUserMedia = vi.fn().mockResolvedValue(stream);
    vi.stubGlobal("navigator", { mediaDevices: { getUserMedia } });

    const onDetection = vi.fn();
    await mockCryDetectionProvider.start(onDetection);
    mockCryDetectionProvider.stop();

    expect(track.stop).toHaveBeenCalled();
    expect(mockCryDetectionProvider.isListening()).toBe(false);

    // Tras detener, simular no debe seguir notificando al listener anterior.
    mockCryDetectionProvider.simulateDetection();
    expect(onDetection).not.toHaveBeenCalled();
  });
});
