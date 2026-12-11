import { Category } from "@entities/Category";
import { Task } from "@entities/Task";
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

@Entity("category_tasks")
@Index("idx_category_tasks_user_id", ["userId"])
@Index("idx_category_tasks_category_id", ["categoryId"])
@Index("idx_category_tasks_task_id", ["taskId"])
export class CategoryTask extends BaseEntity {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column({ name: "user_id", type: "uuid", nullable: false })
    userId: string;

    @ManyToOne(() => User, { nullable: false, eager: false })
    @JoinColumn({ name: "user_id" })
    user: User;

    @Column({ name: "category_id", type: "uuid", nullable: false })
    categoryId: string;

    @Column({ name: "task_id", type: "uuid", nullable: false })
    taskId: string;

    @ManyToOne(() => Category, { nullable: false, eager: false })
    @JoinColumn({ name: "category_id" })
    category: Category;

    @ManyToOne(() => Task, { nullable: false, eager: false })
    @JoinColumn({ name: "task_id" })
    task: Task;

    @CreateDateColumn({ name: "created_at" })
    createdAt: Date;

    @UpdateDateColumn({ name: "updated_at" })
    updatedAt: Date;
}
