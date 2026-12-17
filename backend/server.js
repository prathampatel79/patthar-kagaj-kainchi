const bcrypt = require('bcrypt');

require('dotenv').config()

const { Pool } = require('pg');

const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT
});

pool.query('SELECT NOW()', (err, result) => {
    if (err) {
        console.error('Database connection failed:', err);
    } else {
        console.log('Database connected:', result.rows[0]);
    }
});

const cors = require('cors');


function pickComputerMove() {
    const randomNumber = Math.random()
    let computerMove

    if (randomNumber < 1/3) {
        computerMove = 'rock'
    }
    else if (randomNumber <= 2/3) {
        computerMove = 'paper'
    }
    else {
        computerMove = 'scissors'
    }

    return computerMove;
}


function getResult(playerMove, computerMove) {
    let result = '';
    if (playerMove === 'rock' && computerMove === 'paper') {
        result = 'lose'
    }
    else if (playerMove === 'rock' && computerMove === 'scissors') {
        result = 'win'
    }
    else if (playerMove === 'paper' && computerMove === 'rock') {
        result = 'win'
    }
    else if (playerMove === 'paper' && computerMove === 'scissors') {
        result = 'lose'
    }
    else if (playerMove === 'scissors' && computerMove === 'paper') {
        result = 'win'
    }
    else if (playerMove === 'scissors' && computerMove === 'rock') {
        result = 'lose'
    }
    else {
        result = 'tie'
    }
    return result;
}

const express = require('express');

const app = express();
app.use(express.json());
app.use(cors());

app.get('/', (req, res) => {
    res.send('Rock Paper Scissors Backend is running!');
});


app.post('/play', (req, res) => {
    const playerMove = req.body.playerMove;


    if (playerMove !== 'rock' &&
        playerMove !== 'paper' &&
        playerMove !== 'scissors') {
        return res.status(400).json({
            message: 'Invalid move'
        });
    }

    const computerMove = pickComputerMove();

    const result = getResult(playerMove, computerMove);

    res.json({
        playerMove: playerMove,
        computerMove: computerMove,
        result: result
    });
});

app.get('/test-db', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM users');
        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Database query failed' });
    }
});

app.post('/register', async (req, res) => {
    try {
        // const username = req.body.username;
        // const password = req.body.password;
        //destructuring...
        const { username, password } = req.body;

        if (
            typeof username !== 'string' ||
            typeof password !== 'string'
        ) {
            return res.status(400).json({
                message: 'Username and password must be text'
            });
        }


        //Remove whitespaces
        const cleanUsername = username.trim()


        //checking for empty username/password
        if (cleanUsername === '' || password.trim() === '') {
            return res.status(400).json({
                message: 'Username and password cannot be empty'
            });
        }

        const passwordHash = await bcrypt.hash(password, 10);

        const result = await pool.query(`insert into users (username, password_hash)
            values ($1, $2)
            returning id, username;`,
            [cleanUsername, passwordHash]
        );    

        res.status(201).json({
            message: 'User registered successfully',
            user: result.rows[0]
        });
    } catch (error) {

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
});

app.listen(3000, () => {
    console.log('Server running on port 3000');
});


