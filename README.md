# Study Tracker

Study Tracker organizes tasks by course. Each task has one of three states: todo, doing or done.

## Local API configuration

Use Node.js 26 LTS. From the project root, open PowerShell and run the commands below.

```powershell
cd server
npm ci
Copy-Item .env.example .env
node --env-file=.env --input-type=module -e "import config from './config.js'; console.log(config.port)"
```

This checks the configuration and prints 3000. It does not start a server.
Node loads the environment file before importing the configuration, so no extra package is needed.
Set MONGODB_URI in the local .env file to match your MongoDB instance. Keep credentials out of Git.
