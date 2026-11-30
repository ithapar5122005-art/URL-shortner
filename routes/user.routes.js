import {eq} from 'drizzle-orm';
import express from 'express';
import {db} from '../db/index.js';
import {usertable} from '../models/user.models.js';
import {getUserByEmail} from '../services/user.service.js';
import {hashPasswordWithSalt, verifyPassword} from '../utils/hash.js';
import {createUserToken} from '../utils/token.js';
import {loginPostRequestBodySchema, signupPostRequestBodySchema} from '../validation/request.validation.js';

const router = express.Router();

function isUniqueViolation(error) {
    return typeof error === 'object' && error !== null && 'code' in error && error.code === '23505';
}

router.post('/signup', async (req, res, next) => {
    const validationResult = signupPostRequestBodySchema.safeParse(req.body);
    if (!validationResult.success) {
        return res.status(400).json({error: validationResult.error.format()});
    }

    try {
        const {firstname, lastname, email, password} = validationResult.data;
        const existingUser = await db
            .select({id: usertable.id})
            .from(usertable)
            .where(eq(usertable.email, email))
            .limit(1);

        if (existingUser.length > 0) {
            return res.status(409).json({error: 'An account with this email already exists.'});
        }

        const {salt, passwordHash} = await hashPasswordWithSalt(password);
        const [user] = await db
            .insert(usertable)
            .values({
                firstname,
                lastname: lastname || null,
                email,
                password: passwordHash,
                salt,
            })
            .returning({
                id: usertable.id,
                firstname: usertable.firstname,
                lastname: usertable.lastname,
                email: usertable.email,
                createdAt: usertable.createdAt,
            });

        return res.status(201).json({user});
    } catch (error) {
        if (isUniqueViolation(error)) {
            return res.status(409).json({error: 'An account with this email already exists.'});
        }

        return next(error);
    }
});

router.post('/login', async (req, res, next) => {
    const validationResult = loginPostRequestBodySchema.safeParse(req.body);
    if (!validationResult.success) {
        return res.status(400).json({error: validationResult.error.format()});
    }

    try {
        const {email, password} = validationResult.data;
        const user = await getUserByEmail(email);
        if (!user || !(await verifyPassword(password, user.salt, user.password))) {
            return res.status(401).json({error: 'Invalid email or password.'});
        }

        const token = createUserToken({id: user.id});
        return res.json({token});
    } catch (error) {
        return next(error);
    }
});

export default router;
