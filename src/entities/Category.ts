import { User } from "@entities/User";
import { CategoryType } from "@utils/enums/categoryType";
import {
    BaseEntity,
    Column,
    CreateDateColumn,
    DeleteDateColumn,
    Entity,
    Index,
    JoinColumn,
    ManyToOne,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from "typeorm";

@Entity("categories")
@Index("idx_category_user_name_unique", ["userId", "name"], {
    unique: true,
    where: `"deleted_at" IS NULL`,
})
export class Category extends BaseEntity {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column({ name: "user_id", type: "uuid", nullable: false })
    userId: string;

    @ManyToOne(() => User, (user) => user.categories, { nullable: false, eager: false })
    @JoinColumn({ name: "user_id" })
    user: User;

    @Column({ name: "name", type: "varchar", length: 100, nullable: false })
    name: string;

    @Column({ name: "description", type: "varchar", length: 255, nullable: true })
    description?: string | null;

    @Column({ name: "category_type", type: "enum", enum: CategoryType, nullable: false })
    category_type: CategoryType;

    @CreateDateColumn({ name: "created_at" })
    createdAt: Date;

    @UpdateDateColumn({ name: "updated_at" })
    updatedAt: Date;

    @DeleteDateColumn({ name: "deleted_at", nullable: true })
    deletedAt?: Date | null;
}
