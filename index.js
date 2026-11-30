import 'dotenv/config';
import express from 'express';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {authenticationMiddleware} from './middlewares/auth.middleware.js';
import urlRouter from './routes/url.routes.js';
import userRouter from './routes/user.routes.js';

const app = express();
const port = process.env.PORT ?? 8000;
const projectRoot = dirname(fileURLToPath(import.meta.url));
const frontendDist = resolve(projectRoot, 'client/dist');

app.use(express.json({type: ['application/json', 'application/*+json', 'text/plain']}));
app.use(express.urlencoded({extended: false}));
app.use(authenticationMiddleware);
app.use(express.static(frontendDist));

app.get('/health', (req, res) => {
    return res.json({status: 'Server is up and running...'});
});

app.use('/api/user', userRouter);
app.use('/api', urlRouter);
app.use(userRouter);
app.use('/user', userRouter);
app.use(urlRouter);

app.get('/', (req, res) => {
    return res.json({status: 'Server is up and running...'});
});

app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error?.type === 'entity.parse.failed') {
        return res.status(400).json({error: 'Request body must contain valid JSON.'});
    }

    console.error('Request failed:', error);
    return res.status(500).json({error: 'Internal server error'});
});

app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});
