let score = JSON.parse(localStorage.getItem('score')) || {
        wins: 0,
        losses: 0,
        ties: 0
      };

      updateScoreElement();

      /*
      if (!score) {
        score = {
          wins: 0,
          losses: 0,
          ties: 0
        };
      }
      */

      async function playGame(playerMove) {
        try{
            const response = await fetch('http://localhost:3000/play',{
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              playerMove: playerMove
            })
            });

            if (!response.ok) {
              throw new Error('Request Failed');
            }

          const data = await response.json();

          const computerMove = data.computerMove

          let result

          if (data.result === 'win') {
            result = 'You win.'
          }
          else if (data.result === 'lose') {
            result = 'You lose.'
          }
          else {
            result = 'Tie.'
          }

          //update score
          if (result === 'You win.') {
              score.wins += 1;
          } else if (result === 'You lose.') {
              score.losses += 1;
          } else if (result === 'Tie.') {
              score.ties += 1;
          }

          //save updated score
          localStorage.setItem('score',JSON.stringify(score));
          //update UI
          updateScoreElement();
                
          document.querySelector('.js-result').innerHTML = result;

          document.querySelector('.js-moves').innerHTML = `you
          <img src="access/${playerMove}-emoji.png" alt="image not working">
          <img src="access/${computerMove}-emoji.png" alt="image not working">
          computer`;
        } catch(error) {
          console.error('Something went wrong: ', error);
        }

      }

      function updateScoreElement() {
        document.querySelector('.js-score')
          .innerHTML = `Wins: ${score.wins}, Losses: ${score.losses}, Ties: ${score.ties}`;
      }





