import { User } from "@entities/User";
import {
    BaseEntity,
    Column,
    CreateDateColumn,
    Entity,
    Index,
    JoinColumn,
    ManyToOne,
    PrimaryGeneratedColumn,
} from "typeorm";

@Entity("refresh_tokens")
@Index("idx_refresh_token_hash_unique", ["tokenHash"], { unique: true })
@Index("idx_refresh_token_user_id", ["userId"])
@Index("idx_refresh_token_family_id", ["familyId"])
export class RefreshToken extends BaseEntity {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column({ name: "user_id", type: "uuid", nullable: false })
    userId: string;

    @ManyToOne(() => User, { nullable: false, eager: false, onDelete: "CASCADE" })
    @JoinColumn({ name: "user_id" })
    user: User;

    @Column({ name: "token_hash", type: "varchar", length: 64, nullable: false })
    tokenHash: string;

    @Column({ name: "family_id", type: "uuid", nullable: false })
    familyId: string;

    @Column({ name: "expires_at", type: "timestamptz", nullable: false })
    expiresAt: Date;

    @Column({ name: "revoked_at", type: "timestamptz", nullable: true })
    revokedAt?: Date | null;

    @CreateDateColumn({ name: "created_at" })
    createdAt: Date;
}
