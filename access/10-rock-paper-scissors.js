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

const registerForm = document.getElementById('register-form');

registerForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const username = document.getElementById('register-username').value;

  const password = document.getElementById('register-password').value;

  try {
    const response = await fetch('http://localhost:3000/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({username, password })
    });

    const data = await response.json();

    const authMessage = document.getElementById('auth-message');

    if (response.ok) {
      authMessage.textContent = data.message;
      authMessage.style.color = 'green';
      registerForm.reset();
    } else {
      authMessage.textContent = data.message;
      authMessage.style.color = 'red';
    }

  } catch (error) {
    console.error('Registration failed:' ,error)
  }
});


const loginForm = document.querySelector('#login-form');

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const username = document.querySelector('#login-username').value;
  const password = document.querySelector('#login-password').value;

  try {
    const response = await fetch('http://localhost:3000/login', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ username, password })
    });

    const data = await response.json();

    const loginMessage = document.querySelector('#login-message');

    if (response.ok) {
      loginMessage.style.color = 'green';
      loginMessage.textContent = data.message;
      loginForm.reset();
    }
    else {
      loginMessage.style.color = 'red';
      loginMessage.textContent = data.message;
    }

    await checkLoginStatus();

  } catch (error) {
    console.error('login failed',error)
  }
});


const logoutButton = document.querySelector('#logout-button');

logoutButton.addEventListener('click', async () => {
  try {
    const response = await fetch('http://localhost:3000/logout', {
      method: 'POST',
      credentials: 'include'
    });

    const data = await response.json();

    const logoutMessage = document.querySelector('#logout-message');

    if (response.ok) {
      logoutMessage.style.color = 'green';
      logoutMessage.textContent = data.message;
    } else {
      logoutMessage.style.color = 'red';
      logoutMessage.textContent = data.message;
    }

    await checkLoginStatus();

  } catch (error) {
    console.error('Logout failed:', error)
  }
});


async function checkLoginStatus() {
    try {
        const response = await fetch('http://localhost:3000/profile', {
            credentials: 'include'
        });

        const data = await response.json();

        const logoutButton = document.querySelector('#logout-button');
        const userInfo = document.querySelector('#user-info');
        const authContainer = document.querySelector('.auth-container');

        if (response.ok) {
          logoutButton.style.display = 'block';
          userInfo.textContent = `Logged in as ${data.user.username}`;
          authContainer.style.display = 'none';
        } else {
            logoutButton.style.display = 'none';
            userInfo.textContent = '';
            authContainer.style.display = 'block';
        }

    } catch (error) {
        console.error('Could not check login status:', error);
    }
}

checkLoginStatus();