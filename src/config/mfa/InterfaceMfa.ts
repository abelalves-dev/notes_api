export interface MfaSecret {
    secret: string;
    uri: string;
}

export interface MfaQrCodeOptions {
    width?: number;
    margin?: number;
}

export interface MfaVerifyOptions {
    codeMfa: string;
    secret: string;
    window?: number;
}
