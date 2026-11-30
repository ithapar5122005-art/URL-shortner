import {randomBytes, scrypt as scryptCallback, timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';

const scrypt = promisify(scryptCallback);
const keyLength = 64;

export async function hashPasswordWithSalt(password, userSalt) {
    const salt = userSalt ?? randomBytes(16).toString('hex');
    const passwordHash = (await scrypt(password, salt, keyLength)).toString('hex');
    return {salt, passwordHash};
}

export async function verifyPassword(password, salt, expectedHash) {
    const {passwordHash} = await hashPasswordWithSalt(password, salt);
    const actual = Buffer.from(passwordHash, 'hex');
    const expected = Buffer.from(expectedHash, 'hex');

    return actual.length === expected.length && timingSafeEqual(actual, expected);
}
