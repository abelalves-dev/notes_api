import { Field, ObjectType } from "type-graphql";

@ObjectType()
export class MfaSetupDTO {
    @Field(() => String)
    qrCode: string;

    @Field(() => String)
    secret: string;

    @Field(() => String)
    setupToken: string;
}
