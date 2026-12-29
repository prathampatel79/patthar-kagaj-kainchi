require('dotenv').config();

const path = require('path');
const express = require('express');
const bcrypt = require('bcrypt');
const session = require('express-session');
const cors = require('cors');
const { Pool } = require('pg');
const PostgreSQLStore = require('connect-pg-simple')(session);
const { rateLimit } = require('express-rate-limit');
const crypto = require('crypto');
const helmet = require('helmet');

const app = express();
app.use(helmet({
    contentSecurityPolicy: false
}));

// Middleware
app.use(express.json({ limit: '10kb' }));

if (process.env.NODE_ENV !== 'production') {
    app.use(cors({
        origin: 'http://localhost:5500',
        credentials: true
    }));
}

// Serve frontend
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'index.html'));
});

app.use('/access', express.static(path.join(__dirname, '..', 'access')));

app.set('trust proxy', 1);

// PostgreSQL connection
const pool = new Pool(
    process.env.DATABASE_URL
        ? {
            connectionString: process.env.DATABASE_URL,
            ssl: {
                rejectUnauthorized: false
            }
        }
        : {
            user: process.env.DB_USER,
            host: process.env.DB_HOST,
            database: process.env.DB_NAME,
            password: process.env.DB_PASSWORD,
            port: process.env.DB_PORT
        }
);

app.use(session({
    store: new PostgreSQLStore({
        pool: pool,
        tableName: 'session',
        createTableIfMissing: true
    }),
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 1000 * 60 * 60 * 12
    }
}));



pool.query('SELECT NOW()', (err, result) => {
    if (err) {
        console.error('Database connection failed:', err);
    } else {
        console.log('Database connected:', result.rows[0]);
    }
});

// Game functions
function pickComputerMove() {
    const randomNumber = Math.random();

    let computerMove;

    if (randomNumber < 1 / 3) {
        computerMove = 'rock';
    } else if (randomNumber <= 2 / 3) {
        computerMove = 'paper';
    } else {
        computerMove = 'scissors';
    }

    return computerMove;
}

function getResult(playerMove, computerMove) {
    let result = '';

    if (playerMove === 'rock' && computerMove === 'paper') {
        result = 'lose';
    } else if (playerMove === 'rock' && computerMove === 'scissors') {
        result = 'win';
    } else if (playerMove === 'paper' && computerMove === 'rock') {
        result = 'win';
    } else if (playerMove === 'paper' && computerMove === 'scissors') {
        result = 'lose';
    } else if (playerMove === 'scissors' && computerMove === 'paper') {
        result = 'win';
    } else if (playerMove === 'scissors' && computerMove === 'rock') {
        result = 'lose';
    } else {
        result = 'tie';
    }

    return result;
}


//middleware
function requireAuth(req, res, next) {
    if (!req.session.userId) {
        return res.status(401).json({
            message: 'Not logged in'
        });
    }

    next();
}

function verifyCsrf(req, res, next) {
    const csrfToken = req.headers['x-csrf-token'];
    const sessionToken = req.session.csrfToken;

    if (
        typeof csrfToken !== 'string' ||
        typeof sessionToken !== 'string' ||
        csrfToken.length !== sessionToken.length ||
        !crypto.timingSafeEqual(
            Buffer.from(csrfToken),
            Buffer.from(sessionToken)
        )
    ) {
        return res.status(403).json({
            message: 'Invalid CSRF token'
        });
    }

    next();
}

function verifyCsrfIfLoggedIn(req, res, next) {
    if (req.session.userId) {
        return verifyCsrf(req, res, next);
    }

    next();
}

function verifyOrigin(req, res, next) {
    const allowedOrigins = process.env.NODE_ENV === 'production'
        ? ['https://patthar-kagaj-kainchi.onrender.com']
        : ['http://localhost:5500'];

    const origin = req.headers.origin;

    if (!allowedOrigins.includes(origin)) {
        return res.status(403).json({
            message: 'Invalid request origin'
        });
    }

    next();
}

const loginLimiter = rateLimit({
    windowMs:  1000 * 60 * 15,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        message: 'Too many login attempts. Please try again later.'
    }
});

const registerLimiter = rateLimit({
    windowMs: 1000 * 60 * 60,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        message: 'Too many registration attempts. Please try again later.'
    }
});


app.get('/csrf-token', (req, res) => {
    if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(32).toString('hex');
    }

    req.session.save((error) => {
        if (error) {
            return res.status(500).json({
                message: 'Could not generate CSRF token'
            });
        }
        res.set('Cache-Control', 'no-store');
        res.json({ csrfToken: req.session.csrfToken });
    });
});



// Play route
app.post('/play', verifyCsrfIfLoggedIn, async (req, res) => {
    const playerMove = req.body.playerMove;

    if (
        playerMove !== 'rock' &&
        playerMove !== 'paper' &&
        playerMove !== 'scissors'
    ) {
        return res.status(400).json({
            message: 'Invalid move'
        });
    }

    try {
        const userId = req.session.userId;

        const computerMove = pickComputerMove();
        const result = getResult(playerMove, computerMove);

        if (userId) {
            await pool.query(`
                UPDATE scores
                SET
                    wins = wins + CASE WHEN $2 = 'win' THEN 1 ELSE 0 END,
                    losses = losses + CASE WHEN $2 = 'lose' THEN 1 ELSE 0 END,
                    ties = ties + CASE WHEN $2 = 'tie' THEN 1 ELSE 0 END
                WHERE user_id = $1
            `, [userId, result]);
        }

        let score = null;

        if (userId) {
            const scoreResult = await pool.query(`
                SELECT wins, losses, ties
                FROM scores WHERE
                user_id = $1
                `, [userId]);
        
                score = scoreResult.rows[0];
            } 

        res.json({
            playerMove: playerMove,
            computerMove: computerMove,
            result: result,
            score: score
        });
    } catch (error) {
        console.error('Error while playing game:', error);

        res.status(500).json({
            message: 'Someting went wrong while playing the game.'
        });
    }
});


// Registration route
app.post('/register', verifyOrigin, registerLimiter, async (req, res) => {
    let client = null;
    
    try {
        const { username, password } = req.body;

        if (
            typeof username !== 'string' ||
            typeof password !== 'string'
        ) {
            return res.status(400).json({
                message: 'Username and password must be text'
            });
        }

        const cleanUsername = username.trim();

        if (cleanUsername === '' || password.trim() === '') {
            return res.status(400).json({
                message: 'Username and password cannot be empty'
            });
        }

        if (cleanUsername.length < 3 || cleanUsername.length > 50) {
            return res.status(400).json({
                message: 'Username must be between 3 and 50 characters'
            });
        }

        if (
            password.length < 8 ||
            Buffer.byteLength(password, 'utf8') > 72
        ) {
            return res.status(400).json({
                message: 'Password must be at least 8 characters and no more than 72 bytes'
            });
        }

        const passwordHash = await bcrypt.hash(password, 10);

        client = await pool.connect();
        await client.query('BEGIN');

        const result = await client.query(
            `INSERT INTO users (username, password_hash)
             VALUES ($1, $2)
             RETURNING id, username`,
            [cleanUsername, passwordHash]
        );


        await client.query('COMMIT');


        res.status(201).json({
            message: 'User registered successfully',
            user: result.rows[0]
        });

    } catch (error) {
        if (client) {
            try {
                await client.query('ROLLBACK');
            } catch (rollbackError) {
                console.error('Rollback failed:', rollbackError);
            }
        }
        if (error.code === '23505') {
            return res.status(409).json({
                message: 'Username already exists'
            });
        }

        console.error(error);

        res.status(500).json({
            message: 'Registration failed'
        });
    }
    finally {
        if (client) {
            client.release();
        }
    }
});

// Login route
app.post('/login', verifyOrigin, loginLimiter, async (req, res) => {
    try {
        const { username, password } = req.body;

        if (
            typeof username !== 'string' ||
            typeof password !== 'string'
        ) {
            return res.status(400).json({
                message: 'Username and password should be text'
            });
        }

        const cleanUsername = username.trim();

        if (cleanUsername === '' || password.trim() === '') {
            return res.status(400).json({
                message: 'Username and password cannot be empty'
            });
        }

        const result = await pool.query(
            `SELECT id, password_hash, username
             FROM users
             WHERE username = $1`,
            [cleanUsername]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                message: 'Invalid username or password'
            });
        }

        const storedHash = result.rows[0].password_hash;

        const passwordMatches = await bcrypt.compare(
            password,
            storedHash
        );

        if (!passwordMatches) {
            return res.status(401).json({
                message: 'Invalid username or password'
            });
        }

    req.session.regenerate((error) => {
        if (error) {
            console.error('Session regeneration failed:', error);

            return res.status(500).json({
                message: 'Login failed'
            });
        }

        req.session.userId = result.rows[0].id;

        req.session.save((error) => {
            if (error) {
                console.error('Session save failed:', error);

                return res.status(500).json({
                    message: 'Login failed'
                });
            }

            res.status(200).json({
                message: 'Login successful',
                user: {
                    id: result.rows[0].id,
                    username: result.rows[0].username
                }
            });
        });
    });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: 'Login failed'
        });
    }
});

// Profile route
app.get('/profile', requireAuth, async (req, res) => {
    
    try {
        const result = await pool.query(
            'SELECT id, username FROM users WHERE id = $1',
            [req.session.userId]
        );

        const scoreResult = await pool.query(
            'SELECT wins, losses, ties FROM scores WHERE user_id = $1',
            [req.session.userId]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                message: 'User not found'
            });
        }

        res.set('Cache-Control', 'no-store');

        res.json({
            message: 'You are logged in',
            user: result.rows[0],
            score: scoreResult.rows[0]
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: 'Could not fetch profile'
        });
    }
});

// Logout route
app.post('/logout', requireAuth, verifyCsrf, (req, res) => {
    req.session.destroy((error) => {
        if (error) {
            return res.status(500).json({
                message: 'Logout failed'
            });
        }

        res.clearCookie('connect.sid', {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/'
        });

        res.json({
            message: 'Logged out successfully'
        });
    });
});

//reset-score route
app.post('/reset-score', requireAuth, verifyCsrf, async (req, res) => {
    
    try {
        const result = await pool.query(
            `UPDATE scores
             SET wins = 0, losses = 0, ties = 0
             WHERE user_id = $1
             RETURNING wins, losses, ties`,
            [req.session.userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: 'Score record not found'
            });
        }

        res.json({
            message: 'Score reset successfully',
            score: result.rows[0]
        });

    } catch (error) {
        console.error('Score reset failed:', error);

        res.status(500).json({
            message: 'Could not reset score'
        });
    }
});

// Start server
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
