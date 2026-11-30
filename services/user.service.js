import {eq} from 'drizzle-orm';
import {db} from '../db/index.js';
import {usertable} from '../models/user.models.js';

export async function getUserByEmail(email) {
    const [user] = await db
        .select({
            id: usertable.id,
            firstname: usertable.firstname,
            lastname: usertable.lastname,
            email: usertable.email,
            password: usertable.password,
            salt: usertable.salt,
        })
        .from(usertable)
        .where(eq(usertable.email, email))
        .limit(1);

    return user;
}
