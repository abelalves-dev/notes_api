import {
    BaseEntity,
    Column,
    CreateDateColumn,
    DeleteDateColumn,
    Entity,
    Index,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from "typeorm";
import { UserType } from "@utils/enums/userType";
import { UserGender } from "@utils/enums/userGender";

@Entity("users")
@Index("idx_user_email_unique", ["email"], { unique: true })
export class User extends BaseEntity {
    @PrimaryGeneratedColumn("uuid") id: string;

    @Column({ name: "full_name" })
    fullName: string;

    @Column({ name: "gender", type: "enum", enum: UserGender })
    gender: UserGender;

    @Column({ name: "date_birth" })
    dateBirth: Date;

    @Column({ name: "email", unique: true })
    email: string;

    @Column({ name: "password" })
    password: string;

    @Column({ name: "user_type", type: "enum", enum: UserType })
    typeUser: UserType;

    @CreateDateColumn({ name: "created_at" })
    createdAt: Date;

    @UpdateDateColumn({ name: "updated_at" })
    updatedAt: Date;

    @DeleteDateColumn({ name: "deleted_at", nullable: true })
    deletedAt?: Date | null;
}
