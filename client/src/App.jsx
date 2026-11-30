import {useCallback, useEffect, useMemo, useState} from 'react';
import {ApiError, api} from './api.js';

const TOKEN_KEY = 'linkwell_access_token';
const THEME_KEY = 'linkwell_theme';

function getInitialTheme() {
    const savedTheme = localStorage.getItem(THEME_KEY);
    if (savedTheme === 'light' || savedTheme === 'dark') return savedTheme;
    return window.matchMedia?.('(prefers-color-scheme: dark)')?.matches ? 'dark' : 'light';
}

function Icon({name, size = 20}) {
    const shared = {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
    };

    const paths = {
        link: <><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></>,
        arrow: <><path d="M7 17 17 7" /><path d="M7 7h10v10" /></>,
        copy: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" /></>,
        trash: <><path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="m19 6-1 14H6L5 6" /><path d="M10 11v5M14 11v5" /></>,
        search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
        spark: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" /><path d="m19 14 1 2.5 2 1-2 1L19 21l-1-2.5-2-1 2-1 1-2.5Z" /></>,
        shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="m9 12 2 2 4-4" /></>,
        bolt: <path d="m13 2-3 9h7L9 22l3-9H5l8-11Z" />,
        plus: <><path d="M12 5v14M5 12h14" /></>,
        logout: <><path d="M10 17l5-5-5-5" /><path d="M15 12H3" /><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></>,
        globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18" /><path d="M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" /></>,
        clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
        check: <path d="m5 12 4 4L19 6" />,
        moon: <path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z" />,
        sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></>,
    };

    return <svg {...shared}>{paths[name] || paths.link}</svg>;
}

function ThemeToggle({theme, onToggle}) {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    return (
        <button
            className="theme-toggle"
            type="button"
            onClick={onToggle}
            aria-label={`Switch to ${nextTheme} mode`}
            aria-pressed={theme === 'dark'}
            title={`Switch to ${nextTheme} mode`}
        >
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={17} />
        </button>
    );
}

function getDomain(value) {
    try {
        return new URL(value).hostname.replace(/^www\./, '');
    } catch {
        return value;
    }
}

function formatDate(value) {
    if (!value) return 'Just now';
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? 'Recently added'
        : date.toLocaleDateString(undefined, {month: 'short', day: 'numeric', year: 'numeric'});
}

function Brand({light = false}) {
    return (
        <a className={`brand${light ? ' brand-light' : ''}`} href="/" aria-label="Linkwell home">
            <span className="brand-mark"><Icon name="link" size={19} /></span>
            <span>linkwell</span>
        </a>
    );
}

function AuthScreen({onAuthenticated, theme, onToggleTheme}) {
    const [mode, setMode] = useState('login');
    const [form, setForm] = useState({firstname: '', lastname: '', email: '', password: ''});
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    const isSignup = mode === 'signup';

    function update(event) {
        setForm((current) => ({...current, [event.target.name]: event.target.value}));
    }

    async function submit(event) {
        event.preventDefault();
        setBusy(true);
        setError('');

        try {
            if (isSignup) {
                await api.signup({
                    firstname: form.firstname,
                    lastname: form.lastname || undefined,
                    email: form.email,
                    password: form.password,
                });
            }

            const result = await api.login({email: form.email, password: form.password});
            if (typeof result?.token !== 'string' || !result.token.trim()) {
                throw new Error('The server did not return an access token.');
            }
            onAuthenticated(result.token);
        } catch (requestError) {
            setError(requestError.message || 'We could not complete your request.');
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="auth-page">
            <header className="auth-header">
                <Brand />
                <div className="auth-header-actions">
                    <ThemeToggle theme={theme} onToggle={onToggleTheme} />
                    <span className="header-note"><span className="status-dot" /> Simple links. More possibilities.</span>
                </div>
            </header>

            <main className="auth-layout">
                <section className="welcome-panel">
                    <div className="eyebrow"><span className="eyebrow-line" /> A BETTER WAY TO SHARE</div>
                    <h1>Long links,<br />meet your <span>short story.</span></h1>
                    <p className="welcome-copy">
                        Keep every link tidy, easy to share, and right where you need it.
                        Your next great connection starts here.
                    </p>

                    <div className="welcome-points">
                        <div className="welcome-point"><span className="point-icon"><Icon name="bolt" size={17} /></span><span>Short links in seconds</span></div>
                        <div className="welcome-point"><span className="point-icon"><Icon name="shield" size={17} /></span><span>Your links, your workspace</span></div>
                        <div className="welcome-point"><span className="point-icon"><Icon name="spark" size={17} /></span><span>Clean, memorable sharing</span></div>
                    </div>

                    <div className="preview-card" aria-hidden="true">
                        <div className="preview-top"><span className="preview-badge"><Icon name="link" size={14} /> YOUR LINK, READY</span><span className="preview-dots">•••</span></div>
                        <div className="preview-destination">example.com/articles/a-very-long-link</div>
                        <div className="preview-bottom">
                            <span className="preview-short">your-domain.com/<b>story</b></span>
                            <span className="preview-copy"><Icon name="copy" size={15} /></span>
                        </div>
                    </div>
                    <div className="auth-decoration decoration-one" />
                    <div className="auth-decoration decoration-two" />
                </section>

                <section className="auth-card" aria-labelledby="auth-title">
                    <div className="card-kicker">{isSignup ? 'YOUR SPACE IS A FEW CLICKS AWAY' : 'WELCOME BACK'}</div>
                    <h2 id="auth-title">{isSignup ? 'Create your account' : 'Sign in to Linkwell'}</h2>
                    <p className="auth-subtitle">
                        {isSignup ? 'Start making your links work better.' : 'Your links are waiting right where you left them.'}
                    </p>

                    <form className="auth-form" onSubmit={submit}>
                        {isSignup && (
                            <div className="form-row">
                                <label className="field">
                                    <span>First name</span>
                                    <input name="firstname" autoComplete="given-name" placeholder="Alex" value={form.firstname} onChange={update} required maxLength={55} />
                                </label>
                                <label className="field">
                                    <span>Last name <em>Optional</em></span>
                                    <input name="lastname" autoComplete="family-name" placeholder="Morgan" value={form.lastname} onChange={update} maxLength={55} />
                                </label>
                            </div>
                        )}
                        <label className="field">
                            <span>Email address</span>
                            <input name="email" type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={update} required maxLength={255} />
                        </label>
                        <label className="field">
                            <span>Password</span>
                            <input name="password" type="password" autoComplete={isSignup ? 'new-password' : 'current-password'} placeholder="At least 8 characters" value={form.password} onChange={update} required minLength={8} maxLength={128} />
                        </label>

                        {error && <div className="form-alert" role="alert">{error}</div>}

                        <button className="button button-primary auth-submit" type="submit" disabled={busy}>
                            {busy ? <span className="spinner" /> : null}
                            {busy ? 'Please wait…' : isSignup ? 'Create account' : 'Sign in'}
                            {!busy && <Icon name="arrow" size={17} />}
                        </button>
                    </form>

                    <div className="auth-switch">
                        {isSignup ? 'Already have an account?' : 'New to Linkwell?'}
                        <button type="button" onClick={() => { setMode(isSignup ? 'login' : 'signup'); setError(''); }}>
                            {isSignup ? 'Sign in' : 'Create an account'}
                        </button>
                    </div>
                    <div className="secure-note"><Icon name="shield" size={15} /> Your account details stay private</div>
                </section>
            </main>
            <footer className="auth-footer"><span>© {new Date().getFullYear()} Linkwell</span><span>Thoughtful links for everyday sharing.</span></footer>
        </div>
    );
}

function LinkRow({link, onCopy, onDelete, copied}) {
    const shortUrl = `${window.location.origin}/${link.shortCode}`;
    return (
        <article className="link-row">
            <div className="link-symbol"><Icon name="link" size={19} /></div>
            <div className="link-main">
                <div className="link-address-line">
                    <a className="short-link" href={shortUrl} target="_blank" rel="noreferrer">{shortUrl}</a>
                    <span className="link-date"><Icon name="clock" size={13} /> {formatDate(link.createdAt)}</span>
                </div>
                <a className="destination-link" href={link.targetUrl} target="_blank" rel="noreferrer" title={link.targetUrl}>
                    <span className="destination-icon"><Icon name="globe" size={14} /></span>
                    <span className="destination-domain">{getDomain(link.targetUrl)}</span>
                    <span className="destination-path">{link.targetUrl.replace(/^https?:\/\/[^/]+/i, '') || '/'}</span>
                    <Icon name="arrow" size={13} />
                </a>
            </div>
            <div className="link-actions">
                <button className={`icon-button copy-button${copied ? ' copied' : ''}`} type="button" onClick={() => onCopy(shortUrl)} aria-label={`Copy ${link.shortCode}`} title={copied ? 'Copied' : 'Copy link'}>
                    <Icon name={copied ? 'check' : 'copy'} size={17} />
                </button>
                <button className="icon-button delete-button" type="button" onClick={() => onDelete(link)} aria-label={`Delete ${link.shortCode}`} title="Delete link">
                    <Icon name="trash" size={17} />
                </button>
            </div>
        </article>
    );
}

function Dashboard({token, onLogout, theme, onToggleTheme}) {
    const [links, setLinks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [url, setUrl] = useState('');
    const [code, setCode] = useState('');
    const [search, setSearch] = useState('');
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState(null);
    const [copied, setCopied] = useState('');

    useEffect(() => {
        let current = true;
        setLoading(true);
        api.listLinks(token)
            .then((result) => {
                if (current) setLinks(Array.isArray(result?.codes) ? result.codes : []);
            })
            .catch((error) => {
                if (!current) return;
                if (error instanceof ApiError && error.status === 401) {
                    onLogout();
                    return;
                }
                setNotice({type: 'error', text: error.message || 'Could not load your links.'});
            })
            .finally(() => {
                if (current) setLoading(false);
            });
        return () => { current = false; };
    }, [token, onLogout]);

    const domains = useMemo(
        () => new Set(links.map((link) => getDomain(link.targetUrl))).size,
        [links],
    );
    const latestLink = links.reduce((latest, link) => {
        if (!link.createdAt) return latest;
        return !latest || new Date(link.createdAt) > new Date(latest) ? link.createdAt : latest;
    }, null);
    const filteredLinks = useMemo(() => {
        const query = search.trim().toLowerCase();
        return [...links]
            .filter((link) => !query || `${link.shortCode} ${link.targetUrl}`.toLowerCase().includes(query))
            .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    }, [links, search]);

    async function createLink(event) {
        event.preventDefault();
        setBusy(true);
        setNotice(null);
        try {
            const created = await api.createLink(token, {
                url: url.trim(),
                ...(code.trim() ? {code: code.trim()} : {}),
            });
            setLinks((current) => [created, ...current.filter((item) => item.id !== created.id)]);
            setUrl('');
            setCode('');
            setNotice({type: 'success', text: 'Your short link is ready to share.'});
        } catch (error) {
            if (error instanceof ApiError && error.status === 401) {
                onLogout();
                return;
            }
            setNotice({type: 'error', text: error.message || 'Could not create your short link.'});
        } finally {
            setBusy(false);
        }
    }

    async function copyLink(shortUrl) {
        try {
            await navigator.clipboard.writeText(shortUrl);
            setCopied(shortUrl);
            window.setTimeout(() => setCopied(''), 1800);
        } catch {
            setNotice({type: 'error', text: 'Clipboard access is unavailable in this browser.'});
        }
    }

    async function deleteLink(link) {
        if (!window.confirm(`Delete the short link "${link.shortCode}"?`)) return;
        setNotice(null);
        try {
            await api.deleteLink(token, link.id);
            setLinks((current) => current.filter((item) => item.id !== link.id));
            setNotice({type: 'success', text: 'Short link deleted.'});
        } catch (error) {
            if (error instanceof ApiError && error.status === 401) {
                onLogout();
                return;
            }
            setNotice({type: 'error', text: error.message || 'Could not delete this short link.'});
        }
    }

    return (
        <div className="dashboard-page">
            <header className="dashboard-header">
                <div className="dashboard-header-inner">
                    <Brand />
                    <div className="header-actions">
                        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
                        <span className="workspace-label"><span className="status-dot" /> Workspace</span>
                        <span className="avatar" aria-hidden="true">L</span>
                        <button className="logout-button" type="button" onClick={onLogout} aria-label="Sign out" title="Sign out"><Icon name="logout" size={18} /></button>
                    </div>
                </div>
            </header>

            <main className="dashboard-content">
                <div className="dashboard-heading">
                    <div>
                        <div className="eyebrow"><span className="eyebrow-line" /> YOUR LINK SPACE</div>
                        <h1>Make room for <span>what matters.</span></h1>
                        <p>One calm place for every link you share.</p>
                    </div>
                    <div className="heading-decoration"><span /><span /><span /></div>
                </div>

                <section className="stats-grid" aria-label="Link summary">
                    <div className="stat-card stat-card-primary">
                        <span className="stat-icon"><Icon name="link" size={19} /></span>
                        <span className="stat-label">Total links</span>
                        <strong>{links.length}</strong>
                        <span className="stat-detail">in your workspace</span>
                    </div>
                    <div className="stat-card">
                        <span className="stat-icon stat-icon-green"><Icon name="globe" size={19} /></span>
                        <span className="stat-label">Destinations</span>
                        <strong>{domains}</strong>
                        <span className="stat-detail">unique domains</span>
                    </div>
                    <div className="stat-card">
                        <span className="stat-icon stat-icon-amber"><Icon name="clock" size={19} /></span>
                        <span className="stat-label">Latest link</span>
                        <strong className="stat-date">{latestLink ? formatDate(latestLink) : '—'}</strong>
                        <span className="stat-detail">your most recent share</span>
                    </div>
                </section>

                <section className="create-card" aria-labelledby="create-title">
                    <div className="create-heading">
                        <div className="create-icon"><Icon name="spark" size={20} /></div>
                        <div>
                            <h2 id="create-title">Shorten a link</h2>
                            <p>Paste a destination and make it easy to share.</p>
                        </div>
                    </div>
                    <form className="create-form" onSubmit={createLink}>
                        <label className="create-url-field">
                            <span className="sr-only">Long URL</span>
                            <span className="input-prefix"><Icon name="globe" size={17} /></span>
                            <input type="url" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="Paste your long URL here…" required />
                        </label>
                        <label className="create-code-field">
                            <span className="sr-only">Custom short code</span>
                            <span className="code-prefix">{window.location.host}/</span>
                            <input value={code} onChange={(event) => setCode(event.target.value)} placeholder="custom-name" minLength={3} maxLength={64} pattern="(?:[A-Za-z0-9_]|-)+" title="Use 3–64 letters, numbers, hyphens, or underscores." />
                        </label>
                        <button className="button button-primary create-button" type="submit" disabled={busy}>
                            {busy ? <span className="spinner" /> : <Icon name="plus" size={18} />}
                            {busy ? 'Creating…' : 'Create link'}
                        </button>
                    </form>
                    <div className="create-hint"><Icon name="shield" size={14} /> Links are private to your account and can be removed anytime.</div>
                </section>

                {notice && (
                    <div className={`notice notice-${notice.type}`} role={notice.type === 'error' ? 'alert' : 'status'}>
                        <span className="notice-icon"><Icon name={notice.type === 'success' ? 'check' : 'spark'} size={16} /></span>
                        {notice.text}
                        <button type="button" className="notice-close" onClick={() => setNotice(null)} aria-label="Dismiss message">×</button>
                    </div>
                )}

                <section className="links-section" aria-labelledby="links-title">
                    <div className="links-heading">
                        <div>
                            <div className="section-kicker">YOUR COLLECTION</div>
                            <h2 id="links-title">Your links <span className="count-pill">{links.length}</span></h2>
                        </div>
                        {links.length > 0 && (
                            <label className="search-field">
                                <Icon name="search" size={17} />
                                <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search links" aria-label="Search links" />
                                {search && <button type="button" onClick={() => setSearch('')} aria-label="Clear search">×</button>}
                            </label>
                        )}
                    </div>

                    <div className="links-card">
                        {loading ? (
                            <div className="loading-state"><span className="spinner spinner-dark" /> Loading your links…</div>
                        ) : filteredLinks.length ? (
                            <div className="link-list">
                                {filteredLinks.map((link) => (
                                    <LinkRow key={link.id} link={link} onCopy={copyLink} onDelete={deleteLink} copied={copied === `${window.location.origin}/${link.shortCode}`} />
                                ))}
                            </div>
                        ) : links.length ? (
                            <div className="empty-state">
                                <div className="empty-icon"><Icon name="search" size={22} /></div>
                                <h3>No matching links</h3>
                                <p>Try a different search, or clear the search field.</p>
                                <button className="text-button" type="button" onClick={() => setSearch('')}>Clear search</button>
                            </div>
                        ) : (
                            <div className="empty-state">
                                <div className="empty-icon"><Icon name="link" size={22} /></div>
                                <h3>Your next great link starts here</h3>
                                <p>Paste a long URL above and we’ll make it easy to share.</p>
                            </div>
                        )}
                    </div>
                    <div className="dashboard-footnote"><span className="status-dot" /> Your links stay organized, one share at a time.</div>
                </section>
            </main>
        </div>
    );
}

export default function App() {
    const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || '');
    const [theme, setTheme] = useState(getInitialTheme);

    useEffect(() => {
        document.documentElement.dataset.theme = theme;
        localStorage.setItem(THEME_KEY, theme);
    }, [theme]);

    const authenticate = useCallback((nextToken) => {
        localStorage.setItem(TOKEN_KEY, nextToken);
        setToken(nextToken);
    }, []);

    const logout = useCallback(() => {
        localStorage.removeItem(TOKEN_KEY);
        setToken('');
    }, []);

    const toggleTheme = useCallback(() => {
        setTheme((currentTheme) => currentTheme === 'dark' ? 'light' : 'dark');
    }, []);

    return token
        ? <Dashboard token={token} onLogout={logout} theme={theme} onToggleTheme={toggleTheme} />
        : <AuthScreen onAuthenticated={authenticate} theme={theme} onToggleTheme={toggleTheme} />;
}
