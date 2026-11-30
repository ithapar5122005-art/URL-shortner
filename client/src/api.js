const API_ROOT = '/api';

export class ApiError extends Error {
    constructor(message, status) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
    }
}

function collectMessages(value, messages = []) {
    if (typeof value === 'string') {
        messages.push(value);
    } else if (Array.isArray(value)) {
        value.forEach((item) => collectMessages(item, messages));
    } else if (value && typeof value === 'object') {
        if (Array.isArray(value._errors)) {
            value._errors.forEach((message) => collectMessages(message, messages));
        }
        Object.entries(value)
            .filter(([key]) => key !== '_errors')
            .forEach(([, item]) => collectMessages(item, messages));
    }
    return messages;
}

async function request(path, {token, body, ...options} = {}) {
    const headers = new Headers(options.headers);
    headers.set('Accept', 'application/json');
    if (token) headers.set('Authorization', `Bearer ${token}`);
    if (body !== undefined) headers.set('Content-Type', 'application/json');

    const response = await fetch(`${API_ROOT}${path}`, {
        ...options,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
    });

    const responseText = await response.text();
    let data = null;
    if (responseText) {
        try {
            data = JSON.parse(responseText);
        } catch {
            data = {error: responseText};
        }
    }

    if (!response.ok) {
        const messages = collectMessages(data?.error);
        throw new ApiError(
            messages.join(' ') || `The request failed (${response.status}).`,
            response.status,
        );
    }

    return data;
}

export const api = {
    signup: (body) => request('/user/signup', {method: 'POST', body}),
    login: (body) => request('/user/login', {method: 'POST', body}),
    listLinks: (token) => request('/codes', {token}),
    createLink: (token, body) => request('/shorten', {method: 'POST', token, body}),
    deleteLink: (token, id) => request(`/${encodeURIComponent(id)}`, {method: 'DELETE', token}),
};
