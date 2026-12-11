import { Category } from "@entities/Category";
import { Note } from "@entities/Note";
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
    UpdateDateColumn,
} from "typeorm";

@Entity("category_notes")
@Index("idx_category_notes_user_id", ["userId"])
@Index("idx_category_notes_category_id", ["categoryId"])
@Index("idx_category_notes_note_id", ["noteId"])
export class CategoryNote extends BaseEntity {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column({ name: "user_id", type: "uuid", nullable: false })
    userId: string;

    @ManyToOne(() => User, { nullable: false, eager: false })
    @JoinColumn({ name: "user_id" })
    user: User;

    @Column({ name: "category_id", type: "uuid", nullable: false })
    categoryId: string;

    @Column({ name: "note_id", type: "uuid", nullable: false })
    noteId: string;

    @ManyToOne(() => Category, { nullable: false, eager: false })
    @JoinColumn({ name: "category_id" })
    category: Category;

    @ManyToOne(() => Note, { nullable: false, eager: false })
    @JoinColumn({ name: "note_id" })
    note: Note;

    @CreateDateColumn({ name: "created_at" })
    createdAt: Date;

    @UpdateDateColumn({ name: "updated_at" })
    updatedAt: Date;
}
