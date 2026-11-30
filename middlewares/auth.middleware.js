import {validateUserToken} from '../utils/token.js';
/**
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */

export function authenticationMiddleware(req, res, next) {
    const authHeader = req.get('authorization');
    if (!authHeader) return next();

    const match = authHeader.match(/^Bearer\s+(\S+)$/i);
    if (!match) {
        return res
            .status(400)
            .json({error: 'Authorization header must use the Bearer scheme.'});
    }

    const payload = validateUserToken(match[1]);
    if (!payload) {
        return res.status(401).json({error: 'Invalid or expired token.'});
    }

    req.user = payload;
    return next();
}
/**
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */

export function ensureAuthenticated(req, res, next) {
    if (!req.user?.id) {
        return res
          .status(401)
          .json({error: 'You must be logged in to shorten a URL.'});
    }
    return next();
}