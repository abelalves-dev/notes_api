import { Category } from "@entities/Category";
import { Note } from "@entities/Note";
import { Task } from "@entities/Task";
import { UserGender } from "@utils/enums/userGender";
import { UserType } from "@utils/enums/userType";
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

@Entity("users")
@Index("idx_user_email_unique", ["email"], { unique: true })
@Index("idx_user_username_unique", ["username"], { unique: true })
export class User extends BaseEntity {
    @PrimaryGeneratedColumn("uuid") id: string;

    @Column({ name: "full_name", length: 255 })
    fullName: string;

    @Column({ name: "gender", type: "enum", enum: UserGender })
    gender: UserGender;

    @Column({ name: "date_birth" })
    dateBirth: Date;

    @Column({ name: "username", length: 64 })
    username: string;

    @Column({ name: "email", unique: true, length: 255 })
    email: string;

    @Column({ name: "password", length: 100 })
    password: string;

    @Column({ name: "user_type", type: "enum", enum: UserType })
    typeUser: UserType;

    @Column({ name: "two_factor_enable", type: "boolean", default: false })
    twoFactorEnabled: boolean;

    @Column({ name: "two_factor_secret", type: "varchar", length: 400, nullable: true })
    twoFactorSecret?: string | null;

    @Column({ name: "two_factor_recovery_codes", type: "varchar", length: 1024, nullable: true })
    twoFactorRecoveryCodes?: string | null;

    @OneToMany(() => Category, (category) => category.user, { eager: false })
    categories: Category[];

    @OneToMany(() => Note, (note) => note.user, { eager: false })
    notes: Note[];

    @OneToMany(() => Task, (task) => task.user, { eager: false })
    tasks: Task[];

    @CreateDateColumn({ name: "created_at" })
    createdAt: Date;

    @UpdateDateColumn({ name: "updated_at" })
    updatedAt: Date;

    @DeleteDateColumn({ name: "deleted_at", nullable: true })
    deletedAt?: Date | null;
}
