# Reading List | MERN practical 02

Build a personal reading list with MongoDB, Express, React and Node.js. Add a title and author, mark a book as finished, or remove it. Refresh the page to see which changes were saved.

**Learning outcomes:** Connect to MongoDB, run the frontend and backend in separate terminals, and follow a create, read, update or delete request from React to the database.

**Suggested pace:** 15 minutes for setup, 20 minutes to explore the code, and 25 minutes for the class activity. Allow extra time if you need to set up Atlas for the first time.

## 1. Prepare the project

1. Install Node.js 24.x. Run `node -v` and `npm -v` in a terminal to confirm both work.
2. Extract the ZIP and open the extracted `MERN_Reading_List` folder in VS Code. Work in the extracted folder rather than the ZIP preview.
3. Stop Study Tasks or any other project using ports 5000 or 5173. Press Ctrl+C in the old project terminals.
4. Choose **Atlas or local MongoDB**. If you already have a working MongoDB connection, you can reuse it as long as its database user can read and write to `mern_reading_list`.

### Key files

| File | What it does |
| --- | --- |
| `server/config.js` | Reads and checks the private configuration |
| `server/index.js` | Connects to MongoDB, defines the book schema and runs the API |
| `client/src/App.jsx` | Displays books and sends requests to the API |
| `client/vite.config.js` | Forwards `/api` requests to the backend during development |
| `client/src/style.css` | Styles the form, list and buttons |

The server selects the database `mern_reading_list`. Mongoose stores the book documents in the `books` collection. This is a shared list for whoever connects to the same database; the app has no accounts.

## 2. Configure MongoDB

**Atlas:** Open your cluster and choose **Connect → Drivers → Node.js**. Use a MongoDB database user with read and write access to `mern_reading_list`, and add your current public IP address to the project's IP access list. Copy the full connection string, keeping its options. Replace the username and password placeholders with your database user's credentials and remove the angle brackets. Encode reserved characters in the credentials, such as `@` as `%40` or `#` as `%23`. The Atlas website login is separate from the database user.

**Local option:** Start MongoDB Community Server on your computer and use the following URI. If you only have MongoDB Compass installed, install and start MongoDB Community Server first; Compass is a viewer.

```text
mongodb://127.0.0.1:27017/mern_reading_list
```

**Terminal 1:** From the extracted project root, run these PowerShell commands:

```powershell
cd server
npm ci
Copy-Item .env.example .env
```

On macOS/Linux, use `cp .env.example .env` in place of the last command. If you already have a `.env` in this project, edit it directly and skip the copy.

Open **server/.env**. Keep `PORT=5000` and replace everything after `MONGODB_URI=` with your actual URI on the same line. Save. The name must be exactly `.env`, with no `.txt` extension. Keep the file private.

```powershell
npm run check:env
```

**Checkpoint:** Expect `Configuration OK. No database connection was attempted.` This checks the file and the basic URI format. It does not verify the password, network or database access.

## 3. Start the backend and frontend

### Terminal 1: backend

Stay inside `server` and run:

```powershell
npm run dev
```

Expect `MongoDB connected: mern_reading_list` and an API-ready message. Open [http://127.0.0.1:5000/api/health](http://127.0.0.1:5000/api/health) in your browser.

```json
{"status":"ok","database":"connected"}
```

**Checkpoint:** The health route pings MongoDB. If it fails, fix the backend before starting React. Leave Terminal 1 running.

### Terminal 2: frontend

Open a new terminal at the extracted project root. Run:

```powershell
cd client
npm ci
npm run dev
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173). Add **The Hobbit** by **J. R. R. Tolkien**, then refresh the page. The book should still be there. Try **Mark finished** and refresh again.

### Run it again next time

Keep the same `.env`. Start `npm run dev` inside `server` and again in a second terminal inside `client`. You only need to repeat `npm ci` if the dependencies change or `node_modules` is missing. Press Ctrl+C in both terminals to stop the app.

## 4. Follow a request through the app

When you select **Mark finished**, React sends `{ "finished": true }` in a PATCH request. Vite forwards the request to Express on port 5000. Express checks the ID and value, then Mongoose changes that document in MongoDB. The API returns the updated book, and React replaces the matching book in its state.

| Method and path | Purpose | Success |
| --- | --- | --- |
| `GET /api/health` | Ping MongoDB | 200 |
| `GET /api/books` | Read all saved books | 200 + array |
| `POST /api/books` | Create from a title and author | 201 + new book |
| `PATCH /api/books/:id` | Change the finished status | 200 + updated book |
| `DELETE /api/books/:id` | Remove the selected book | 204, no response body |

The book document has a `title`, an `author` and a Boolean `finished` field. MongoDB gives each book an `_id`. The server also records `createdAt` and `updatedAt`.

### Read the code in this order

1. In `server/config.js`, find where the server reads `.env` from its own folder.
2. In `server/index.js`, find `bookSchema`, the routes and the call to `mongoose.connect()`.
3. In `client/src/App.jsx`, find the `useEffect` that loads the books and the handlers that add, update and delete them.
4. In `client/vite.config.js`, find the development proxy. The browser calls the API; only the backend connects to MongoDB.

## 5. Class activity | Test the full CRUD cycle

**Work in pairs for about 25 minutes.** One person uses the app while the other checks each request in the browser's developer tools. Swap roles for the second book.

| Action | Expected result |
| --- | --- |
| Add two books with different titles | Both appear with the To read badge |
| Mark one finished and reload | The Finished badge is still there |
| Change it back to To read | The badge and finished count update |
| Delete the other book and reload | The deleted book stays absent |
| Try to add a title containing only spaces | The app rejects the entry |

In your browser, open **Developer Tools → Network** and select the request sent when you mark a book finished. Record its method, status code and JSON payload. Find the same book in Atlas Data Explorer or MongoDB Compass under `mern_reading_list.books`.

**Small code change:** Add a **To read** count next to the finished count. In `App.jsx`, calculate `books.length - finishedCount` and display it in the list heading. Confirm the count changes when you add a book, finish it, or delete it. You can calculate this value from the existing books.

**Submit:** A screenshot showing the working app, a screenshot of the successful PATCH request, and two sentences explaining why the finished status survives a reload. Keep credentials out of screenshots.

## 6. Troubleshoot in this order

| Symptom | What to check |
| --- | --- |
| `Create server/.env` | Run `Get-ChildItem -Force -Name .env*` in `server`. Look for `.env.txt` or a missing copy. |
| `Add MONGODB_URI=` | Check the spelling and that a value follows the equals sign. |
| `Replace the URI placeholder` | Remove the template text and angle brackets. Paste the complete URI. |
| `Configuration OK` but authentication fails | Check the database username, password, access to `mern_reading_list` and URI encoding. |
| `DNS lookup failed` | Check your network. In Atlas Connect → Drivers, turn off the SRV option if available and copy the entire generated standard URI. |
| `Cannot reach MongoDB` | Start the local service, or verify the Atlas cluster is running and your current IP is allowed. |
| Port already in use | Stop the old process on port 5000 or 5173. Keep the defaults for this exercise. |
| React cannot load books | Open `/api/health` on port 5000 first. Restart the backend if needed, then reload React. |

After editing `.env`, stop and restart the backend. This app reads `server/.env` directly, so a leftover terminal-level `MONGODB_URI` cannot override it. On Windows, if PowerShell blocks `npm.ps1`, use `npm.cmd` instead of `npm`.

### Official references

- [Node.js downloads](https://nodejs.org/en/download)
- [Atlas driver connection setup](https://www.mongodb.com/docs/atlas/driver-connection/)
- [Atlas connection troubleshooting](https://www.mongodb.com/docs/atlas/troubleshoot-connection/)
- [MongoDB Community installation](https://www.mongodb.com/docs/manual/administration/install-community/)
