# Study Tracker

Study Tracker groups tasks by course. The home page lists the newest tasks first. You can filter by course and status, open a course page, edit a due date or change a task from To do to In progress or Done.

## Run with Docker Compose

Install Docker Desktop with Linux containers or Docker Engine with Compose v2. Start Docker, then run these commands in PowerShell.

~~~powershell
git clone https://github.com/laythkarzoun/study-tracker-bonus.git
cd study-tracker-bonus
Copy-Item .env.example .env
~~~

On Linux or macOS, use `cp .env.example .env` for the last step. In the root .env file, set MONGO_INITDB_ROOT_PASSWORD to a fresh random string of at least 24 letters and digits. For example, `openssl rand -hex 24` generates a suitable value. Leave the URI expression in place. Compose substitutes the username and password into it.

| Root setting | Purpose |
| --- | --- |
| MONGO_INITDB_ROOT_USERNAME | Initial database user. The example uses studyadmin. |
| MONGO_INITDB_ROOT_PASSWORD | Required local password. Keep it out of Git. |
| MONGODB_URI | Connect to mongo on port 27017, use study_bonus for data and admin for authentication. |
| NODE_ENV | production in Compose, development when running locally |
| PORT | Internal API port, 3000 by default. nginx reads the same value. |
| WEB_PORT | Host port for nginx, 8080 by default |

~~~sh
docker compose up -d --build
docker compose exec api node seed.js
docker compose ps
~~~

Open [http://localhost:8080](http://localhost:8080). If WEB_PORT changed, use that port instead. Seeding an empty database creates two courses and five tasks. Running the seed again checks the course code and the course/title pair before inserting. Run it before editing the examples. Stop the stack with `docker compose down`. The volume keeps the original MongoDB credentials, so changing .env alone does not change an existing database user.

## Run without Docker

Use Node.js 26 LTS and a running local MongoDB instance. Start both terminals in the project root. In the first terminal, configure the API. The development URI assumes MongoDB is available only on the local machine at 127.0.0.1:27017. Edit server/.env if your local MongoDB uses authentication.

~~~powershell
cd server
npm ci
Copy-Item .env.example .env
npm run seed
npm run dev
~~~

In the second terminal, start the React client.

~~~sh
cd client
npm ci
npm run dev
~~~

Open [http://localhost:5173](http://localhost:5173). Vite forwards requests starting with /api to the development API at 127.0.0.1:3000. The client uses relative URLs. If you change the local API port, adjust the Vite proxy too.

The development commands use Node's built-in `--env-file` option. It loads settings before config.js runs and avoids an extra package. Docker starts the API with `node server.js` and supplies the variables through Compose.

## Project structure

| File or folder | What it does |
| --- | --- |
| server/config.js | Reads the environment once, checks the URI, converts the port to a number and freezes the settings. |
| server/server.js | Connects to MongoDB, waits for the course index and listens on 0.0.0.0. |
| server/app.js | Sets up JSON parsing, mounts both routers, then adds the missing route and error middleware. |
| server/models | Course and Task define field rules. schemaOptions.js enables timestamps and replaces _id with id while removing __v. |
| server/routes/courses.js | Lists, reads, creates, edits and deletes courses. It checks for tasks before deleting. |
| server/routes/tasks.js | Handles task CRUD, checks the course and returns filtered pages with course details. |
| server/routes/courseWrites.js | Orders task creation and course deletion in one API process. |
| server/middleware/HttpError.js | Stores a status, a message and optional field details. |
| server/middleware/notFound.js | Turns unmatched URLs into 404 errors. |
| server/middleware/errorHandler.js | Produces one JSON error format and logs unexpected errors on the server. |
| server/seed.js | Inserts sample courses and tasks. |
| client/src/api | Wraps fetch, handles empty responses and passes server messages to the interface. |
| client/src/pages and components | Display the task list and course page, filters, editing forms and delete confirmations. |
| client/nginx.conf | Serves the React build and forwards API requests to the api service. |
| compose.yaml | Connects nginx, api and mongo, defines health checks and keeps MongoDB data in a named volume. |

## Section 8 · Design questions

**1. Why separate app.js from server.js?**

The app file decides how requests are handled. The server file connects to MongoDB and starts listening only when the database is ready. This lets a test import the Express app without starting another server on port 3000.

**2. Why is the error handler last?**

Express moves forward through the middleware list when a route throws an error or rejects a promise. If the handler came before the routers, Express would skip it for those errors. The client could then receive the default HTML error page instead of the expected JSON.

**3. Why can a course page fail on refresh?**

Clicking a link inside React lets React Router choose a page. Refreshing sends the full URL to nginx, which has no file named after the course ID. The try_files rule falls back to index.html so React Router can load the correct page. API requests have their own location.

**4. Why use mongo:27017?**

Compose gives each service a name on the project network. Inside the API container, localhost points to the API container itself. The hostname mongo reaches the database container on its internal port.

**5. Why avoid publishing the database port?**

The browser only needs nginx, and the API can already reach MongoDB internally. Publishing a database port creates an unnecessary way to reach it from outside the project network. Docker can route published traffic through NAT and forwarding rules before the usual host firewall input checks, so relying on those checks alone can leave the port reachable. See [Docker and ufw](https://docs.docker.com/engine/network/packet-filtering-firewalls/#docker-and-ufw).

**6. When would you serve React from Express or nginx?**

For a small demo, Express can serve the compiled files and the API with one process to manage. For this project, nginx handles static files and forwards only API calls to Express. This keeps the page available even when the API stops, although the page cannot load tasks until the API returns.

**7. What is the difference between down and down -v?**

The normal down command removes the containers and project network but keeps the named database volume. Adding -v removes the volume too. The next startup would create an empty database.

## Self-study

### [Waiting for MongoDB](https://docs.docker.com/compose/how-tos/startup-order/)

A running MongoDB container may still be creating its first user.<br>
The health check signs in with mongosh and sends a ping to the mongo service.<br>
The API waits for service_healthy and then connects through Mongoose.<br>
nginx waits for the API to answer a request for courses.

### [Mongoose pagination](https://mongoosejs.com/docs/api/query.html)

sort puts new tasks first and uses the ID to break ties.<br>
skip moves past (page − 1) × limit tasks, then limit sets the page size.<br>
countDocuments uses the same filters to count all matching tasks before pagination.<br>
A maximum of 50 keeps a single request from loading too many tasks and their course details.

### [Compose environment variables](https://docs.docker.com/compose/how-tos/environment-variables/set-environment-variables/)

Compose resolves `${VARIABLE}` in the YAML using shell variables and the project .env file.<br>
A service can use env_file to load variables into its container from a file.<br>
The environment mapping sets individual variables and overrides matching env_file entries.<br>
This project passes the port to nginx without sending database credentials to it.

## Challenges

- A successful DELETE returns 204 with an empty body. The request helper checks for that status before calling response.json().
- Two simultaneous requests could create a task while deleting its course. The API orders those operations in one process. This queue does not protect independent API replicas or external writers.
- The course code must stay unique even if two requests arrive together. The MongoDB index enforces that rule and the error handler maps duplicate key errors to 409.
- Changing a filter while on page two can hide matching tasks. The interface returns to page one when the filter changes.

## Repeating the checks

The Verify Study Tracker Bonus workflow uses a clean checkout on main and creates temporary credentials. It builds the stack, runs the checks and saves a verified README artifact before pushing the test results. The final section records the tested commit and links to its run.

To reproduce the checks manually, use a disposable clone with default ports, Docker Compose, Bash, curl, jq, Python 3, Playwright and Chromium. Use a new volume and the root .env described above. The checks create sample records, stop and recreate the stack, stop the API briefly and test database authentication.

~~~sh
python3 -m venv .venv
source .venv/bin/activate
pip install playwright
python -m playwright install chromium
docker compose up -d --build
bash checks/verify.sh
docker compose down
~~~

<details>
<summary>Local nginx and Express checks before the Compose run</summary>

The following commands ran against the production React build served by local nginx on port 8080, with Express and MongoDB running locally. The nginx upstream and static directory were adjusted for local processes. These checks did not recreate containers or test MongoDB authentication.

~~~text
$ curl -sS -i -X GET http://localhost:8080/api/courses
HTTP/1.1 200 OK
[{"name":"Database Systems","code":"DB201","createdAt":"2026-12-31T19:06:34.683Z","updatedAt":"2026-12-31T19:06:34.683Z","id":"6b36a7bab219a993413045c7"},{"name":"Web Programming","code":"WEB101","createdAt":"2026-12-31T19:06:34.678Z","updatedAt":"2026-12-31T19:06:34.678Z","id":"6b36a7bab219a993413045c6"}]

$ curl -sS -i -X POST http://localhost:8080/api/tasks -H Content-Type:\ application/json --data \{\"title\":
HTTP/1.1 400 Bad Request
{"error":{"status":400,"message":"Invalid JSON","details":[]}}

$ curl -sS -i -X GET http://localhost:8080/api/tasks/bad-id
HTTP/1.1 400 Bad Request
{"error":{"status":400,"message":"Invalid id","details":[]}}

$ curl -sS -i -X GET http://localhost:8080/api/tasks/000000000000000000000000
HTTP/1.1 404 Not Found
{"error":{"status":404,"message":"Task not found","details":[]}}

$ curl -sS -i -X POST http://localhost:8080/api/tasks -H Content-Type:\ application/json --data \{\"title\":\"No\ course\"\,\"course\":\"000000000000000000000000\"\}
HTTP/1.1 404 Not Found
{"error":{"status":404,"message":"Course does not exist","details":[]}}

$ curl -sS -i -X POST http://localhost:8080/api/courses -H Content-Type:\ application/json --data \{\"name\":\"X\"\,\"code\":\"SHORT\"\}
HTTP/1.1 400 Bad Request
{"error":{"status":400,"message":"Validation failed","details":[{"field":"name","message":"Path `name` (`X`, length 1) is shorter than the minimum allowed length (2)."}]}}

$ curl -sS -i -X POST http://localhost:8080/api/courses -H Content-Type:\ application/json --data \{\"name\":\"Duplicate\"\,\"code\":\"\ web101\ \"\}
HTTP/1.1 409 Conflict
{"error":{"status":409,"message":"Duplicate value","details":[{"field":"code","message":"This course code is already in use"}]}}

$ curl -sS -i -X DELETE http://localhost:8080/api/courses/6b36a7bab219a993413045c6
HTTP/1.1 409 Conflict
{"error":{"status":409,"message":"Delete the tasks in this course first","details":[]}}

$ curl -sS -i -X GET http://localhost:8080/api/unknown
HTTP/1.1 404 Not Found
{"error":{"status":404,"message":"Cannot GET /api/unknown","details":[]}}

$ curl -sS -i -X GET http://localhost:8080/api/tasks\?limit=51
HTTP/1.1 400 Bad Request
{"error":{"status":400,"message":"Invalid pagination","details":[]}}

$ curl -sS -i -X GET http://localhost:8080/api/tasks\?status=late
HTTP/1.1 400 Bad Request
{"error":{"status":400,"message":"Invalid status","details":[]}}

$ curl -sS -i -X GET http://localhost:8080/api/tasks\?course=bad
HTTP/1.1 400 Bad Request
{"error":{"status":400,"message":"Invalid course id","details":[]}}

$ curl -sS -i -X GET http://localhost:8080/api/tasks\?status=done
HTTP/1.1 200 OK
{"items":[{"title":"Draw an ER diagram","course":{"name":"Database Systems","code":"DB201","id":"6b36a7bab219a993413045c7"},"status":"done","createdAt":"2026-12-31T19:06:34.693Z","updatedAt":"2026-12-31T19:06:34.693Z","id":"6b36a7bab219a993413045cb"},{"title":"Create a React form","course":{"name":"Web Programming","code":"WEB101","id":"6b36a7bab219a993413045c6"},"status":"done","createdAt":"2026-12-31T19:06:34.687Z","updatedAt":"2026-12-31T19:06:34.687Z","id":"6b36a7bab219a993413045c8"}],"page":1,"limit":10,"total":2}

$ curl -sS -i -X GET http://localhost:8080/api/tasks\?course=6b36a7bab219a993413045c6
HTTP/1.1 200 OK
{"items":[{"title":"Review React Router","course":{"name":"Web Programming","code":"WEB101","id":"6b36a7bab219a993413045c6"},"status":"todo","createdAt":"2026-12-31T19:06:34.691Z","updatedAt":"2026-12-31T19:06:34.691Z","id":"6b36a7bab219a993413045ca"},{"title":"Test the API routes","course":{"name":"Web Programming","code":"WEB101","id":"6b36a7bab219a993413045c6"},"status":"doing","createdAt":"2026-12-31T19:06:34.690Z","updatedAt":"2026-12-31T19:06:34.690Z","id":"6b36a7bab219a993413045c9"},{"title":"Create a React form","course":{"name":"Web Programming","code":"WEB101","id":"6b36a7bab219a993413045c6"},"status":"done","createdAt":"2026-12-31T19:06:34.687Z","updatedAt":"2026-12-31T19:06:34.687Z","id":"6b36a7bab219a993413045c8"}],"page":1,"limit":10,"total":3}

$ curl -sS -i -X GET http://localhost:8080/api/tasks\?page=2\&limit=2
HTTP/1.1 200 OK
{"items":[{"title":"Review React Router","course":{"name":"Web Programming","code":"WEB101","id":"6b36a7bab219a993413045c6"},"status":"todo","createdAt":"2026-12-31T19:06:34.691Z","updatedAt":"2026-12-31T19:06:34.691Z","id":"6b36a7bab219a993413045ca"},{"title":"Test the API routes","course":{"name":"Web Programming","code":"WEB101","id":"6b36a7bab219a993413045c6"},"status":"doing","createdAt":"2026-12-31T19:06:34.690Z","updatedAt":"2026-12-31T19:06:34.690Z","id":"6b36a7bab219a993413045c9"}],"page":2,"limit":2,"total":5}

$ curl -sS -i -X POST http://localhost:8080/api/tasks -H Content-Type:\ application/json --data \{\"title\":\"Check\ persistence\"\,\"course\":\"6b36a7bab219a993413045c6\"\}
HTTP/1.1 201 Created
{"title":"Check persistence","course":{"name":"Web Programming","code":"WEB101","id":"6b36a7bab219a993413045c6"},"status":"todo","createdAt":"2026-12-31T19:06:36.055Z","updatedAt":"2026-12-31T19:06:36.055Z","id":"6b36a7bce8c6cef6daa78e82"}

$ curl -sS -i -X PATCH http://localhost:8080/api/tasks/6b36a7bce8c6cef6daa78e82 -H Content-Type:\ application/json --data \{\"status\":\"late\"\}
HTTP/1.1 400 Bad Request
{"error":{"status":400,"message":"Validation failed","details":[{"field":"status","message":"`late` is not a valid enum value for path `status`."}]}}

$ curl -sS -i -X PATCH http://localhost:8080/api/tasks/6b36a7bce8c6cef6daa78e82 -H Content-Type:\ application/json --data \{\"status\":\"doing\"\}
HTTP/1.1 200 OK
{"title":"Check persistence","course":{"name":"Web Programming","code":"WEB101","id":"6b36a7bab219a993413045c6"},"status":"doing","createdAt":"2026-12-31T19:06:36.055Z","updatedAt":"2026-12-31T19:06:36.094Z","id":"6b36a7bce8c6cef6daa78e82"}

$ curl -sS -i -X GET http://localhost:8080/api/tasks/6b36a7bce8c6cef6daa78e82
HTTP/1.1 200 OK
{"title":"Check persistence","course":{"name":"Web Programming","code":"WEB101","id":"6b36a7bab219a993413045c6"},"status":"doing","createdAt":"2026-12-31T19:06:36.055Z","updatedAt":"2026-12-31T19:06:36.094Z","id":"6b36a7bce8c6cef6daa78e82"}

$ curl -sS -i -X DELETE http://localhost:8080/api/tasks/6b36a7bce8c6cef6daa78e82
HTTP/1.1 204 No Content


Reloaded http://localhost:8080/courses/6b36a7bab219a993413045c6 in Chromium. HTTP 200
Web Programming still displayed 4 tasks, including Review React Router.
~~~

</details>

<!-- RESULTS -->
## Section 7 · Docker Compose evidence

Verified commit af50e1c4ca74fcd2e41ed9e4b39f7016fa7a509d on Thu Dec 31 19:16:44 UTC 2026. [Workflow run](https://github.com/laythkarzoun/study-tracker-bonus/actions/runs/53023463176)

The curl transcript retains HTTP status lines and response bodies.

~~~text
$ docker compose ps
NAME                          IMAGE                       COMMAND                  SERVICE   CREATED          STATUS                    PORTS
study-tracker-bonus-api-1     study-tracker-bonus-api     "docker-entrypoint.s…"   api       12 seconds ago   Up 6 seconds (healthy)    
study-tracker-bonus-mongo-1   mongo:8.0                   "docker-entrypoint.s…"   mongo     12 seconds ago   Up 11 seconds (healthy)   27017/tcp
study-tracker-bonus-nginx-1   study-tracker-bonus-nginx   "/docker-entrypoint.…"   nginx     12 seconds ago   Up Less than a second     0.0.0.0:8080->80/tcp, [::]:8080->80/tcp
$ docker compose exec -T api node seed.js
Courses: 2
Tasks: 5
$ docker compose exec -T api node seed.js
Courses: 2
Tasks: 5
$ curl -sS -i -X GET http://localhost:8080/api/courses
HTTP/1.1 200 OK
[{"name":"Database Systems","code":"DB201","createdAt":"2026-12-31T19:14:54.362Z","updatedAt":"2026-12-31T19:14:54.362Z","id":"6b36a9aebc1f53ee49f925bb"},{"name":"Web Programming","code":"WEB101","createdAt":"2026-12-31T19:14:54.358Z","updatedAt":"2026-12-31T19:14:54.358Z","id":"6b36a9aebc1f53ee49f925ba"}]

$ curl -sS -i -X POST http://localhost:8080/api/tasks -H Content-Type:\ application/json --data \{\"title\":
HTTP/1.1 400 Bad Request
{"error":{"status":400,"message":"Invalid JSON","details":[]}}

$ curl -sS -i -X GET http://localhost:8080/api/tasks/bad-id
HTTP/1.1 400 Bad Request
{"error":{"status":400,"message":"Invalid id","details":[]}}

$ curl -sS -i -X GET http://localhost:8080/api/tasks/000000000000000000000000
HTTP/1.1 404 Not Found
{"error":{"status":404,"message":"Task not found","details":[]}}

$ curl -sS -i -X POST http://localhost:8080/api/tasks -H Content-Type:\ application/json --data \{\"title\":\"No\ course\"\,\"course\":\"000000000000000000000000\"\}
HTTP/1.1 404 Not Found
{"error":{"status":404,"message":"Course does not exist","details":[]}}

$ curl -sS -i -X POST http://localhost:8080/api/courses -H Content-Type:\ application/json --data \{\"name\":\"X\"\,\"code\":\"SHORT\"\}
HTTP/1.1 400 Bad Request
{"error":{"status":400,"message":"Validation failed","details":[{"field":"name","message":"Path `name` (`X`, length 1) is shorter than the minimum allowed length (2)."}]}}

$ curl -sS -i -X POST http://localhost:8080/api/courses -H Content-Type:\ application/json --data \{\"name\":\"Duplicate\"\,\"code\":\"\ web101\ \"\}
HTTP/1.1 409 Conflict
{"error":{"status":409,"message":"Duplicate value","details":[{"field":"code","message":"This course code is already in use"}]}}

$ curl -sS -i -X DELETE http://localhost:8080/api/courses/6b36a9aebc1f53ee49f925ba
HTTP/1.1 409 Conflict
{"error":{"status":409,"message":"Delete the tasks in this course first","details":[]}}

$ curl -sS -i -X GET http://localhost:8080/api/unknown
HTTP/1.1 404 Not Found
{"error":{"status":404,"message":"Cannot GET /api/unknown","details":[]}}

$ curl -sS -i -X GET http://localhost:8080/api/tasks\?limit=51
HTTP/1.1 400 Bad Request
{"error":{"status":400,"message":"Invalid pagination","details":[]}}

$ curl -sS -i -X GET http://localhost:8080/api/tasks\?status=late
HTTP/1.1 400 Bad Request
{"error":{"status":400,"message":"Invalid status","details":[]}}

$ curl -sS -i -X GET http://localhost:8080/api/tasks\?course=bad
HTTP/1.1 400 Bad Request
{"error":{"status":400,"message":"Invalid course id","details":[]}}

$ curl -sS -i -X GET http://localhost:8080/api/tasks\?status=done
HTTP/1.1 200 OK
{"items":[{"title":"Draw an ER diagram","course":{"name":"Database Systems","code":"DB201","id":"6b36a9aebc1f53ee49f925bb"},"status":"done","createdAt":"2026-12-31T19:14:54.372Z","updatedAt":"2026-12-31T19:14:54.372Z","id":"6b36a9aebc1f53ee49f925bf"},{"title":"Create a React form","course":{"name":"Web Programming","code":"WEB101","id":"6b36a9aebc1f53ee49f925ba"},"status":"done","createdAt":"2026-12-31T19:14:54.366Z","updatedAt":"2026-12-31T19:14:54.366Z","id":"6b36a9aebc1f53ee49f925bc"}],"page":1,"limit":10,"total":2}

$ curl -sS -i -X GET http://localhost:8080/api/tasks\?course=6b36a9aebc1f53ee49f925ba
HTTP/1.1 200 OK
{"items":[{"title":"Review React Router","course":{"name":"Web Programming","code":"WEB101","id":"6b36a9aebc1f53ee49f925ba"},"status":"todo","createdAt":"2026-12-31T19:14:54.370Z","updatedAt":"2026-12-31T19:14:54.370Z","id":"6b36a9aebc1f53ee49f925be"},{"title":"Test the API routes","course":{"name":"Web Programming","code":"WEB101","id":"6b36a9aebc1f53ee49f925ba"},"status":"doing","createdAt":"2026-12-31T19:14:54.369Z","updatedAt":"2026-12-31T19:14:54.369Z","id":"6b36a9aebc1f53ee49f925bd"},{"title":"Create a React form","course":{"name":"Web Programming","code":"WEB101","id":"6b36a9aebc1f53ee49f925ba"},"status":"done","createdAt":"2026-12-31T19:14:54.366Z","updatedAt":"2026-12-31T19:14:54.366Z","id":"6b36a9aebc1f53ee49f925bc"}],"page":1,"limit":10,"total":3}

$ curl -sS -i -X GET http://localhost:8080/api/tasks\?page=2\&limit=2
HTTP/1.1 200 OK
{"items":[{"title":"Review React Router","course":{"name":"Web Programming","code":"WEB101","id":"6b36a9aebc1f53ee49f925ba"},"status":"todo","createdAt":"2026-12-31T19:14:54.370Z","updatedAt":"2026-12-31T19:14:54.370Z","id":"6b36a9aebc1f53ee49f925be"},{"title":"Test the API routes","course":{"name":"Web Programming","code":"WEB101","id":"6b36a9aebc1f53ee49f925ba"},"status":"doing","createdAt":"2026-12-31T19:14:54.369Z","updatedAt":"2026-12-31T19:14:54.369Z","id":"6b36a9aebc1f53ee49f925bd"}],"page":2,"limit":2,"total":5}

$ curl -sS -i -X POST http://localhost:8080/api/tasks -H Content-Type:\ application/json --data \{\"title\":\"Check\ persistence\"\,\"course\":\"6b36a9aebc1f53ee49f925ba\"\}
HTTP/1.1 201 Created
{"title":"Check persistence","course":{"name":"Web Programming","code":"WEB101","id":"6b36a9aebc1f53ee49f925ba"},"status":"todo","createdAt":"2026-12-31T19:14:54.993Z","updatedAt":"2026-12-31T19:14:54.993Z","id":"6b36a9ae99a0d064d980e574"}

$ curl -sS -i -X PATCH http://localhost:8080/api/tasks/6b36a9ae99a0d064d980e574 -H Content-Type:\ application/json --data \{\"status\":\"late\"\}
HTTP/1.1 400 Bad Request
{"error":{"status":400,"message":"Validation failed","details":[{"field":"status","message":"`late` is not a valid enum value for path `status`."}]}}

$ curl -sS -i -X PATCH http://localhost:8080/api/tasks/6b36a9ae99a0d064d980e574 -H Content-Type:\ application/json --data \{\"status\":\"doing\"\}
HTTP/1.1 200 OK
{"title":"Check persistence","course":{"name":"Web Programming","code":"WEB101","id":"6b36a9aebc1f53ee49f925ba"},"status":"doing","createdAt":"2026-12-31T19:14:54.993Z","updatedAt":"2026-12-31T19:14:55.039Z","id":"6b36a9ae99a0d064d980e574"}

$ docker compose down
$ docker compose up -d
$ curl -sS -i -X GET http://localhost:8080/api/tasks/6b36a9ae99a0d064d980e574
HTTP/1.1 200 OK
{"title":"Check persistence","course":{"name":"Web Programming","code":"WEB101","id":"6b36a9aebc1f53ee49f925ba"},"status":"doing","createdAt":"2026-12-31T19:14:54.993Z","updatedAt":"2026-12-31T19:14:55.039Z","id":"6b36a9ae99a0d064d980e574"}

The named volume kept the same task. docker compose down -v would also have removed that volume and its data.
$ python3 checks/refresh.py http://localhost:8080/courses/6b36a9aebc1f53ee49f925ba
Reloaded http://localhost:8080/courses/6b36a9aebc1f53ee49f925ba in Chromium. HTTP 200
Web Programming still displayed 4 tasks, including Review React Router.
$ docker compose stop api
$ curl -sS -o /dev/null -w "%{http_code}" http://localhost:8080/api/tasks
504
$ docker compose start api
nginx timed out waiting for the unavailable API upstream.
$ docker compose exec -T mongo mongosh --quiet study_bonus --eval db.tasks.countDocuments\(\{\}\)
MongoServerError: Command aggregate requires authentication
$ docker compose exec -T mongo sh -c mongosh\ --quiet\ study_bonus\ --authenticationDatabase\ admin\ -u\ \"\$MONGO_INITDB_ROOT_USERNAME\"\ -p\ \"\$MONGO_INITDB_ROOT_PASSWORD\"\ --eval\ \"db.tasks.countDocuments\(\{\}\)\"
6
$ curl -sS -i -X DELETE http://localhost:8080/api/tasks/6b36a9ae99a0d064d980e574
HTTP/1.1 204 No Content


~~~
