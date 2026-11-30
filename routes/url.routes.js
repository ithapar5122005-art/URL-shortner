import {and, eq} from 'drizzle-orm';
import express from 'express';
import {nanoid} from 'nanoid';
import {db} from '../db/index.js';
import {urlsTable} from '../models/index.js';
import {ensureAuthenticated} from '../middlewares/auth.middleware.js';
import {shortenPostRequestBodySchema, urlIdSchema} from '../validation/request.validation.js';

const router = express.Router();

function isUniqueViolation(error) {
    let currentError = error;
    while (currentError && typeof currentError === 'object') {
        if ('code' in currentError && currentError.code === '23505') {
            return true;
        }

        currentError = 'cause' in currentError ? currentError.cause : null;
    }

    return false;
}

router.post('/shorten', ensureAuthenticated, async (req, res, next) => {
    const requestBody = req.body;
    const normalizedBody = requestBody && typeof requestBody === 'object' && !Array.isArray(requestBody)
        ? {
            ...requestBody,
            url: requestBody.url ?? requestBody.targetUrl ?? requestBody.targetURL,
        }
        : requestBody;
    const validationResult = shortenPostRequestBodySchema.safeParse(normalizedBody);
    if (!validationResult.success) {
        return res.status(400).json({error: validationResult.error.format()});
    }

    const {url, code} = validationResult.data;
    const shortCode = code ?? nanoid(8);

    try {
        const [existingUrl] = await db
            .select({id: urlsTable.id})
            .from(urlsTable)
            .where(eq(urlsTable.shortCode, shortCode))
            .limit(1);

        if (existingUrl) {
            return res.status(409).json({error: 'That short code is already in use.'});
        }

        const [createdUrl] = await db
            .insert(urlsTable)
            .values({
                shortCode,
                targetUrl: url,
                userId: req.user.id,
            })
            .returning({
                id: urlsTable.id,
                shortCode: urlsTable.shortCode,
                targetUrl: urlsTable.targetUrl,
                createdAt: urlsTable.createdAt,
            });

        return res.status(201).json(createdUrl);
    } catch (error) {
        if (isUniqueViolation(error)) {
            return res.status(409).json({error: 'That short code is already in use.'});
        }

        return next(error);
    }
});
router.get('/codes', ensureAuthenticated, async (req, res, next) => {
    try {
        const codes = await db
            .select()
            .from(urlsTable)
            .where(eq(urlsTable.userId, req.user.id));

        return res.json({codes});
    } catch (error) {
        return next(error);
    }
});
router.delete('/:id', ensureAuthenticated, async (req, res, next) => {
    const validationResult = urlIdSchema.safeParse(req.params.id);
    if (!validationResult.success) {
        return res.status(400).json({error: 'A valid URL ID is required.'});
    }

    try {
        const [deletedUrl] = await db
            .delete(urlsTable)
            .where(and(
                eq(urlsTable.id, validationResult.data),
                eq(urlsTable.userId, req.user.id),
            ))
            .returning({id: urlsTable.id});

        if (!deletedUrl) {
            return res.status(404).json({error: 'Short URL not found.'});
        }

        return res.status(200).json({deleted: true});
    } catch (error) {
        return next(error);
    }
});


router.get('/:shortCode', async (req, res, next) => {
    try {
        const [url] = await db
            .select({targetUrl: urlsTable.targetUrl})
            .from(urlsTable)
            .where(eq(urlsTable.shortCode, req.params.shortCode))
            .limit(1);

        if (!url) {
            return res.status(404).json({error: 'Short URL not found.'});
        }

        return res.redirect(url.targetUrl);
    } catch (error) {
        return next(error);
    }
});

export default router;
