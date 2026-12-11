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

@Entity("task_links")
@Index("idx_task_link_user_id", ["userId"])
@Index("idx_task_link_task_one_id", ["taskOneId"])
@Index("idx_task_link_task_two_id", ["taskTwoId"])
export class TaskLink extends BaseEntity {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column({ name: "user_id", type: "uuid", nullable: false })
    userId: string;

    @ManyToOne(() => User, { nullable: false, eager: false })
    @JoinColumn({ name: "user_id" })
    user: User;

    @Column({ name: "task_one_id", type: "uuid", nullable: false })
    taskOneId: string;

    @Column({ name: "task_two_id", type: "uuid", nullable: false })
    taskTwoId: string;

    @ManyToOne(() => Task, { nullable: false, eager: false })
    @JoinColumn({ name: "task_one_id" })
    taskOne: Task;

    @ManyToOne(() => Task, { nullable: false, eager: false })
    @JoinColumn({ name: "task_two_id" })
    taskTwo: Task;

    @CreateDateColumn({ name: "created_at" })
    createdAt: Date;

    @UpdateDateColumn({ name: "updated_at" })
    updatedAt: Date;
}
