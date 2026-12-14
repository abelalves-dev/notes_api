import { randomUUID } from "node:crypto";

import { USER_NOT_AUTHORIZED } from "@config/constatns";
import { env } from "@config/env";
import { RefreshToken } from "@entities/RefreshToken";
import { type NoteContext, noteContext } from "@middlewares/context/NoteContext";
import { decodeRefreshToken } from "@middlewares/jwt/decodeRefreshToken";
import { encodeRefreshToken } from "@middlewares/jwt/encodeRefreshToken";
import { hashToken } from "@utils/crypto/hashToken";
import type { EntityManager } from "typeorm";

export interface RotatedRefreshToken {
    userId: string;
    refreshToken: string;
}

const expiresAt = (): Date => new Date(Date.now() + env.jwt.refreshExpiresIn * 1000);

async function createWithin(
    manager: EntityManager,
    userId: string,
    familyId: string,
): Promise<string> {
    const token = encodeRefreshToken({ id: userId, familyId });

    await manager.getRepository(RefreshToken).insert({
        userId,
        tokenHash: hashToken(token),
        familyId,
        expiresAt: expiresAt(),
    });

    return token;
}

export async function issueRefreshToken(context: Pick<NoteContext, "id">): Promise<string> {
    const familyId = randomUUID();

    return noteContext(context, (manager) => createWithin(manager, context.id, familyId));
}

export async function rotateRefreshToken(token?: string): Promise<RotatedRefreshToken> {
    if (!token) throw new Error(USER_NOT_AUTHORIZED);

    const { id: userId, familyId } = decodeRefreshToken(token);
    const tokenHash = hashToken(token);

    return noteContext({ id: userId }, async (manager) => {
        const repository = manager.getRepository(RefreshToken);
        const current = await repository.findOneBy({ tokenHash, userId });

        if (!current || current.revokedAt || current.expiresAt.getTime() <= Date.now()) {
            // Reuse or expiration: revoke every token of this family (rotation safety).
            await repository.update({ familyId, userId }, { revokedAt: new Date() });

            throw new Error(USER_NOT_AUTHORIZED);
        }

        await repository.update({ id: current.id }, { revokedAt: new Date() });

        const refreshToken = await createWithin(manager, userId, familyId);

        return { userId, refreshToken };
    });
}

export async function revokeRefreshToken(token?: string): Promise<void> {
    if (!token) return;

    let claims;

    try {
        claims = decodeRefreshToken(token);
    } catch {
        return;
    }

    await noteContext({ id: claims.id }, (manager) =>
        manager
            .getRepository(RefreshToken)
            .update({ tokenHash: hashToken(token), userId: claims.id }, { revokedAt: new Date() }),
    );
}
