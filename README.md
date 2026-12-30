# Rock Paper Scissors

A full-stack Rock Paper Scissors game built using HTML, CSS, JavaScript, Node.js, Express.js and PostgreSQL.

Users can register, log in, play the game, track their scores and reset their scores. Guest users can also play without saving their scores.

## Live Demo

[Play Rock Paper Scissors](https://patthar-kagaj-kainchi.onrender.com/)

## Features

- Play Rock Paper Scissors against the computer.
- Register and log in with an account.
- Play as a guest without saving scores.
- Track wins, losses and ties for registered users.
- Reset saved scores.
- Secure password storage using bcrypt.
- Session-based authentication.
- CSRF protection and rate limiting.

## Tech Stack

**Frontend:**
- HTML
- CSS
- JavaScript

**Backend:**
- Node.js
- Express.js

**Database:**
- PostgreSQL

**Security:**
- bcrypt
- Express-session
- CSRF protection
- Rate limiting

## Project Structure

```text
patthar-kagaj-kainchi/
├── access/
│   ├── rock-paper-scissors.css
│   └── rock-paper-scissors.js
├── backend/
│   ├── migrations/
│   │   ├── 001_create_users.sql
│   │   ├── 002_create_scores.sql
│   │   └── 003_create_user_score_trigger.sql
│   ├── migrate.js
│   └── server.js
├── index.html
└── README.md
```

## Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/prathampatel79/patthar-kagaj-kainchi.git
   ```

2. Navigate to the backend directory:

   ```bash
   cd patthar-kagaj-kainchi/backend
   ```

3. Install dependencies:

   ```bash
   npm install
   ```

## Environment Variables

Create a `.env` file inside the `backend` directory.

Configure the following variables:

```env
NODE_ENV=development
PORT=3000

DB_USER=your_database_username
DB_HOST=localhost
DB_NAME=your_database_name
DB_PASSWORD=your_database_password
DB_PORT=5432

SESSION_SECRET=your_session_secret
```

Alternatively, you can use `DATABASE_URL` instead of the individual `DB_USER`, `DB_HOST`, `DB_NAME`, `DB_PASSWORD`, and `DB_PORT` variables.

Never commit your actual `.env` file or credentials to GitHub.

## Database Setup

Make sure PostgreSQL is installed and running, and create the database specified in your `.env` file.

Run the database migrations:

```bash
npm run migrate
```

## Running the Application

Start the backend server:

```bash
npm start
```

Open the application at:

```text
http://localhost:3000
```