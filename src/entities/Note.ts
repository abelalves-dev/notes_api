import { User } from "@entities/User";
import {
    BaseEntity,
    Column,
    CreateDateColumn,
    DeleteDateColumn,
    Entity,
    Index,
    JoinColumn,
    ManyToOne,
    OneToMany,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from "typeorm";

import { CategoryNote } from "./CategoryNote";

@Entity("notes")
@Index("idx_note_user_title_unique", ["userId", "title"], {
    unique: true,
    where: `"deleted_at" IS NULL`,
})
export class Note extends BaseEntity {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column({ name: "user_id", type: "uuid", nullable: false })
    userId: string;

    @ManyToOne(() => User, (user) => user.notes, { nullable: false, eager: false })
    @JoinColumn({ name: "user_id" })
    user: User;

    @Column({ name: "title", type: "varchar", length: 255, nullable: false })
    title: string;

    @Column({ name: "content", type: "text", nullable: true })
    content?: string | null;

    @OneToMany(() => CategoryNote, (cat) => cat.note, { eager: false })
    categoryNotes: CategoryNote[];

    @CreateDateColumn({ name: "created_at" })
    createdAt: Date;

    @UpdateDateColumn({ name: "updated_at" })
    updatedAt: Date;

    @DeleteDateColumn({ name: "deleted_at", nullable: true })
    deletedAt?: Date | null;
}
