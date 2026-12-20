import { User } from "@entities/User";
import { TaskPriority } from "@utils/enums/taskPriority";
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

import { CategoryTask } from "./CategoryTask";

@Entity("tasks")
@Index("idx_tasks_user_id", ["userId"])
export class Task extends BaseEntity {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column({ name: "user_id", type: "uuid", nullable: false })
    userId: string;

    @ManyToOne(() => User, (user) => user.tasks, { nullable: false, eager: false })
    @JoinColumn({ name: "user_id" })
    user: User;

    @Column({ name: "is_done", type: "boolean", nullable: false, default: false })
    isDone: boolean;

    @Column({ name: "title", type: "varchar", length: 255, nullable: false })
    title: string;

    @Column({ name: "description", type: "varchar", length: 512, nullable: true })
    description?: string | null;

    @Column({
        name: "priority",
        type: "enum",
        enum: TaskPriority,
        nullable: false,
        default: TaskPriority.MEDIUM,
    })
    priority: TaskPriority;

    @OneToMany(() => CategoryTask, (cat) => cat.task, { eager: false })
    categoryTasks: CategoryTask[];

    @CreateDateColumn({ name: "created_at" })
    createdAt: Date;

    @UpdateDateColumn({ name: "updated_at" })
    updatedAt: Date;

    @DeleteDateColumn({ name: "deleted_at", nullable: true })
    deletedAt?: Date | null;
}
