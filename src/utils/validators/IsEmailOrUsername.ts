import { InterfaceMessage } from "@utils/validators/interfaceMessage";
import { isEmail, registerDecorator } from "class-validator";

const USERNAME_REGEX = /^[a-z_][a-z0-9_-]+$/;

export function isUsername(value: string): boolean {
    return USERNAME_REGEX.test(value);
}

export function isUsernameOrEmail(value: string): boolean {
    return isEmail(value) || isUsername(value);
}

export function IsUsername(options?: InterfaceMessage): PropertyDecorator {
    return (object: object, propertyName: string | symbol): void => {
        registerDecorator({
            name: "isUsername",
            target: object.constructor,
            propertyName: propertyName as string,
            options: {
                message: options?.message ?? "Username must be valid.",
            },
            validator: {
                validate(value: unknown): boolean {
                    return typeof value === "string" && isUsername(value);
                },
            },
        });
    };
}

export function IsUsernameOrEmail(options?: InterfaceMessage): PropertyDecorator {
    return (object: object, propertyName: string | symbol): void => {
        registerDecorator({
            name: "isUsernameOrEmail",
            target: object.constructor,
            propertyName: propertyName as string,
            options: {
                message: options?.message ?? "Email or username must be valid.",
            },
            validator: {
                validate(value: unknown): boolean {
                    return typeof value === "string" && isUsernameOrEmail(value);
                },
            },
        });
    };
}
