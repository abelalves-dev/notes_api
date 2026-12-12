import { toDataURL } from "qrcode";

import { type MfaQrCodeOptions } from "./InterfaceMfa";

export async function generateQRCode(uri: string, options: MfaQrCodeOptions = {}): Promise<string> {
    if (!uri.trim()) {
        throw new Error("MFA URI is required.");
    }

    return await toDataURL(uri, {
        errorCorrectionLevel: "M",
        margin: 2,
        width: 300,
        ...options,
    });
}
