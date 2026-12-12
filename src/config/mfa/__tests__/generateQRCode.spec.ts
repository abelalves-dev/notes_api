import { generateQRCode } from "../generateQRCode";

const URI =
    "otpauth://totp/Notes%20API:john%40example.com?issuer=Notes%20API&secret=JBSWY3DPEHPK3PXP&algorithm=SHA1&digits=6&period=30";

function pngWidth(dataUrl: string): number {
    const buffer = Buffer.from(dataUrl.split(",")[1], "base64");

    return buffer.readUInt32BE(16);
}

describe("generateQRCode", () => {
    it("returns a PNG data URL", async () => {
        const qrCode = await generateQRCode(URI);

        expect(qrCode.startsWith("data:image/png;base64,")).toBe(true);
        expect(qrCode.length).toBeGreaterThan(100);
    });

    it("renders a 300px wide image by default", async () => {
        const qrCode = await generateQRCode(URI);

        expect(pngWidth(qrCode)).toBe(300);
    });

    it("respects a custom width", async () => {
        const qrCode = await generateQRCode(URI, { width: 120 });

        expect(pngWidth(qrCode)).toBe(120);
    });

    it("generates different images for different URIs", async () => {
        const [first, second] = await Promise.all([
            generateQRCode(URI),
            generateQRCode(URI.replace("JBSWY3DPEHPK3PXP", "KRSXG5CTMVRXEZLU")),
        ]);

        expect(first).not.toBe(second);
    });

    it.each(["", "   "])("rejects an empty URI (%p)", async (uri) => {
        await expect(generateQRCode(uri)).rejects.toThrow("MFA URI is required.");
    });
});
