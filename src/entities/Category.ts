import { User } from "@entities/User";
import {
    BaseEntity,
    Column,
    CreateDateColumn,
    DeleteDateColumn,
    Entity,
    Index,
    OneToMany,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from "typeorm";

@Entity("categories")
@Index("idx_category_name_unique", ["name"], { unique: true })
export class Category extends BaseEntity {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column({ name: "user_id", type: "uuid", nullable: false })
    userId: string;

    @OneToMany(() => User, (user) => user.id)
    user: User;

    @Column({ name: "name", type: "varchar", length: 100, nullable: false })
    name: string;

    @Column({ name: "description", type: "varchar", length: 255, nullable: true })
    description?: string | null;

    @CreateDateColumn({ name: "created_at" })
    createdAt: Date;

    @UpdateDateColumn({ name: "updated_at" })
    updatedAt: Date;

    @DeleteDateColumn({ name: "deleted_at", nullable: true })
    deletedAt?: Date | null;
}
