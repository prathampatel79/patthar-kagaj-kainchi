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

app.listen(3000, () => {
    console.log('Server running on port 3000');
});


