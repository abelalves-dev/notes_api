import { Field, ObjectType } from "type-graphql";

import { MfaSetupDTO } from "./MfaSetupDTO";
import { UserDTO } from "./UserDTO";

@ObjectType()
export class LoginResult {
    @Field(() => UserDTO, { nullable: true })
    user?: UserDTO;

    @Field(() => MfaSetupDTO, { nullable: true })
    mfaSetup?: MfaSetupDTO;
}
