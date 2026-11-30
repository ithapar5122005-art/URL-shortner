import jwt from 'jsonwebtoken';
import {userTokenSchema} from '../validation/token.validation.js';

export function createUserToken(payload) {
    const validationResult = userTokenSchema.safeParse(payload);
    if (!validationResult.success) {
        throw new Error(validationResult.error.message);
    }

    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
        throw new Error('JWT_SECRET is not configured.');
    }

    return jwt.sign(validationResult.data, jwtSecret);
}

export function validateUserToken(token) {
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
        throw new Error('JWT_SECRET is not configured.');
    }

    try {
        const payload = jwt.verify(token, jwtSecret);
        const validationResult = userTokenSchema.safeParse(payload);
        return validationResult.success ? validationResult.data : null;
    } catch (error) {
        if (error instanceof jwt.JsonWebTokenError) {
            return null;
        }

        throw error;
    }
}
