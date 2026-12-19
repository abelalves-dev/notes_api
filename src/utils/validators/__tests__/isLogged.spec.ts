import { USER_NOT_AUTHENTICATED } from "@config/constatns";
import { type NoteContext } from "@middlewares/context/NoteContext";
import { UserType } from "@utils/enums/userType";

import { isLogged } from "../isLogged";

const user: NoteContext = {
    id: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    fullName: "John Doe",
    typeUser: UserType.BASIC,
};

describe("isLogged", () => {
    it("resolves when a user is provided", async () => {
        await expect(isLogged(user)).resolves.toBeUndefined();
    });

    it("rejects USER_NOT_AUTHENTICATED when no user is provided", async () => {
        await expect(isLogged()).rejects.toThrow(USER_NOT_AUTHENTICATED);
    });
});
