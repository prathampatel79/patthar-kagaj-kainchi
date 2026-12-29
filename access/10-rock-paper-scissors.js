const API_BASE_URL = window.location.port === '5500'
    ? 'http://localhost:3000'
    : '';

let csrfToken = null;


async function getCsrfToken() {
    const response = await fetch(`${API_BASE_URL}/csrf-token`, {
        credentials: 'include'
    });

    if (!response.ok) {
        throw new Error('Failed to get CSRF token');
    }

    const data = await response.json();

    csrfToken = data.csrfToken;
    console.log('CSRF token received:', Boolean(csrfToken));
}

async function playGame(playerMove) {
  try{
      const response = await fetch(`${API_BASE_URL}/play`,{
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken
      },
      body: JSON.stringify({
        playerMove: playerMove
      })
      });

      if (!response.ok) {
        throw new Error('Request Failed');
      }

    const data = await response.json();

    document.querySelectorAll('.move-button').forEach(button => {
        button.classList.remove('selected-move');
    });

    const selectedButton = document.querySelector(
        `.move-button[data-move="${playerMove}"]`
    );

    selectedButton.classList.add('selected-move');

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

    updateScoreElement(data.score);
          
    const resultElement = document.querySelector('.js-result');

    resultElement.textContent = result;
    resultElement.className = `js-result result ${data.result}`;

    resultElement.style.animation = 'none';
    resultElement.offsetHeight;
    resultElement.style.animation = '';

    document.querySelector('.js-moves').innerHTML = `you
    <img src="access/${playerMove}-emoji.png" alt="image not working">
    <img src="access/${computerMove}-emoji.png" alt="image not working">
    computer`;
  } catch(error) {
    console.error('Something went wrong: ', error);
  }

}

function updateScoreElement(score) {
  if (!score) {
      document.querySelector('.js-score').innerHTML =
      'Guest scores are not saved.';
      return;
  }
  document.querySelector('.js-score').innerHTML = `
    <span class="score-item wins">Wins: ${score.wins}</span>
    <span class="score-item losses">Losses: ${score.losses}</span>
    <span class="score-item ties">Ties: ${score.ties}</span>
  `;
}

const registerForm = document.getElementById('register-form');

registerForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const username = document.getElementById('register-username').value;

  const password = document.getElementById('register-password').value;

  try {
    const response = await fetch(`${API_BASE_URL}/register`, {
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
    const response = await fetch(`${API_BASE_URL}/login`, {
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
      await getCsrfToken();
      loginMessage.className = 'success-message';
      loginMessage.textContent = data.message;
      loginForm.reset();
      document.querySelector('#logout-message').textContent = '';
    }
    else {
      loginMessage.className = 'error-message';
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
    const response = await fetch(`${API_BASE_URL}/logout`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'X-CSRF-Token': csrfToken
      }
    });

    const data = await response.json();

    const logoutMessage = document.querySelector('#logout-message');

    if (response.ok) {
        logoutMessage.className = 'success-message';
        logoutMessage.textContent = data.message;

        const loginMessage = document.querySelector('#login-message');
        loginMessage.textContent = '';
        loginMessage.className = '';
        csrfToken = null;
    } else {
        logoutMessage.className = 'error-message';
        logoutMessage.textContent = data.message;
    }

    await checkLoginStatus();

  } catch (error) {
    console.error('Logout failed:', error)
  }
});

const registerSection = document.querySelector('#register-section');
const loginSection = document.querySelector('#login-section');

const showLoginButton = document.querySelector('#show-login');
const showRegisterButton = document.querySelector('#show-register');

// Show Login by default
registerSection.style.display = 'none';

showLoginButton.addEventListener('click', () => {
    registerSection.style.display = 'none';
    loginSection.style.display = 'block';
});

showRegisterButton.addEventListener('click', () => {
    loginSection.style.display = 'none';
    registerSection.style.display = 'block';
});

const resetScoreButton = document.querySelector('#reset-score-button');

resetScoreButton.addEventListener('click', resetScore);

async function resetScore() {
  try {
    const response = await fetch(`${API_BASE_URL}/reset-score`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'X-CSRF-Token': csrfToken
      }
    });

    const data = await response.json();

    if (response.ok) {
      updateScoreElement(data.score);
    }

    console.log(data.message);

  } catch (error) {
    console.error('Reset score failed:', error);
  }
}


async function checkLoginStatus() {
    try {
        const response = await fetch(`${API_BASE_URL}/profile`, {
            credentials: 'include'
        });

        const data = await response.json();

        console.log('Profile status:', response.status, data);

        const logoutButton = document.querySelector('#logout-button');
        const userInfo = document.querySelector('#user-info');
        const authContainer = document.querySelector('.auth-container');

        if (response.ok) {
          await getCsrfToken();

          logoutButton.style.display = 'block';
          userInfo.className = 'success-message';
          userInfo.textContent = `${data.message} — ${data.user.username}`;
          authContainer.style.display = 'none';
          updateScoreElement(data.score);
        } else {
            logoutButton.style.display = 'none';
            userInfo.textContent = '';
            authContainer.style.display = 'block';
            updateScoreElement(null);
        }

    } catch (error) {
        console.error('Could not check login status:', error);
    }
}

checkLoginStatus();