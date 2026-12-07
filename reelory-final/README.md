# Reelory — Movie and TV Streaming Tracker

**N423 Final Project**

**Live website:** ADD YOUR FIREBASE HOSTING LINK HERE AFTER DEPLOYING

**GitHub:** ADD YOUR GITHUB REPOSITORY LINK HERE

## About the project

Reelory is a website that helps people keep track of movies and TV shows. Users can find real titles, check where they can watch them, and save the ones they want to watch. After watching something, users can change its status, give it a rating, write notes, or remove it from their list.

The site is made to be easy to use. It has three main pages: **My List**, **Find Movies**, and **Where to Watch**. Each extra screen has a Back button. The site works on phones, tablets, and computers.

The final design keeps the navy-blue background, gold buttons, movie cards, and layout from the approved Reelory prototype.

## What the website does

1. **Log in / Create account:** Users sign in with an email and password. They can also try a guest account. Firebase Authentication handles sign-in and sign-out.
2. **My List:** The first page shows saved movies and shows. Titles are grouped into **Watching Now** and **Want to Watch**.
3. **Find Movies:** Users type a movie or TV show name. Reelory searches the TMDB API. The results show the real title, year, and poster when available.
4. **Movie Details:** Users see the description, genre, release date, TMDB rating, and streaming services.
5. **Where to Watch:** Users check streaming availability in the United States. When provided, Reelory shows subscription, free, rental, and purchase services separately.
6. **Add to My List:** Users save a title with the starting status **Want to Watch**.
7. **Change My Details:** Users choose **Want to Watch**, **Watching Now**, or **Watched**, rate it from 1 to 10, and write notes.
8. **TV Progress:** For TV shows, users can save their current season and episode.
9. **Watched History:** Everything marked **Watched** appears on the Watched History screen.
10. **Remove:** Users can delete any saved movie or show.
11. **Back Buttons:** Detail pages, editing, streaming, search, and history have Back buttons.

## CRUD (Create, Read, Update, Delete)

| CRUD action | What the user does | What Firebase does |
| --- | --- | --- |
| **Create** | Click **Add to My List** | `setDoc` adds a movie to the user's Firestore watchlist. |
| **Read** | Open **My List** | `onSnapshot` reads the saved movies and shows. |
| **Update** | Click **Change My Details**, then **Save Changes** | `updateDoc` updates status, notes, ratings, or TV progress. |
| **Delete** | Click **Remove** and confirm | `deleteDoc` removes the movie from Firestore. |

Saved information is stored online under the signed-in person's user ID. Firestore security rules prevent one account from reading another account's list.

## Technologies

- **HTML** — Website structure
- **CSS** — Colors, buttons, cards, and responsive layout
- **JavaScript** — Buttons, forms, navigation, and API data
- **Vite** — Development server and production build
- **Firebase Authentication** — Email/password accounts, guest accounts, and logout
- **Firebase Firestore** — Online database for the watchlist, ratings, notes, and season/episode progress
- **Firebase Hosting** — Live website hosting
- **TMDB API** — Real movie and TV search, posters, descriptions, genres, release dates, ratings, and U.S. streaming providers
- **GitHub** — Project source code and README

## Pages in the project

1. Welcome / Log in / Create Account
2. My List
3. Find Movies & TV Shows
4. Where to Watch
5. Movie or TV Show Details
6. Change My Details
7. Watched History

## Data saved in Firestore

Each signed-in user has their own documents at:

`users/{userId}/watchlist/{movie_or_tv_id}`

Each document can contain:

- TMDB movie/show ID, title, type, poster, description, genre, and release date
- Streaming service names and details from TMDB
- Watch status: `want`, `watching`, or `watched`
- Personal rating from 0 to 10 (0 means no rating)
- Personal notes
- TV season and episode
- Created and updated dates

## What the API does and does not provide

The app calls TMDB's **multi-search**, **movie/TV details**, and **watch-provider** endpoints. The results shown in Reelory are real data only after TMDB is configured. Streaming information is for the **United States** and can change.

The original proposal says to show coming-to-streaming and leaving-streaming dates **when available from the API**. TMDB does not reliably give those dates, so the site says **Date not provided** instead of showing made-up dates.

Streaming data comes from TMDB / JustWatch. The website includes the attribution that the data providers require. TMDB does not endorse Reelory.

## How to set up and run the finished website

The code is ready, but you must create or connect **your own Firebase project and TMDB API key** before it can use real accounts, database records, or movie searches.

### Step 1 — Make a Firebase project

1. Open https://console.firebase.google.com/.
2. Create a Firebase project.
3. Add a **Web app** to the project.
4. In **Project settings → Your apps**, copy the web app configuration values.
5. Open **Authentication → Sign-in method** and enable **Email/Password** and **Anonymous**.
6. Open **Firestore Database** and create a database in production mode. The rules in this project will be deployed later.

### Step 2 — Get a TMDB key

1. Open https://www.themoviedb.org/settings/api and create/request an API key.
2. Copy the **API Key (v3)**. Do not copy a private account password or a private bearer token.
3. You can review TMDB API docs at https://developer.themoviedb.org/.

**Important:** A Vite variable starting with `VITE_` is included in the browser code. Treat the TMDB v3 key here as a browser-visible key, not as a private secret. Rotate or restrict it if necessary. A production app serving many users should use a secure server-side proxy for private credentials.

### Step 3 — Add the project settings

1. Copy `.env.example` and name the copy `.env`.
2. Fill in your Firebase values and `VITE_TMDB_API_KEY`.
3. Do not put `.env` on GitHub. It is already listed in `.gitignore`.

Example commands:

```bash
cp .env.example .env
npm install
npm run dev
```

Vite will show a local address, usually `http://localhost:5173`. Open it in a browser.

### Step 4 — Test the database and API

1. Create an account using an email and password.
2. Click **Find Movies** and search for a real movie.
3. Open its details and check the poster, description, and streaming options.
4. Click **Add to My List**. The title should appear in **My List**.
5. Open the title, click **Change My Details**, and change it to **Watching Now**.
6. Save a rating and notes. For a TV show, also set the season and episode.
7. Refresh the page. The same changes should still be there because Firebase saved them.
8. Mark the title **Watched** and open **Watched History**.
9. Click **Remove**, confirm the deletion, and refresh. The title should still be gone.
10. Log out and log back in to check your saved list again.

You can also see the saved documents in the Firebase Console under Firestore Database.

### Step 5 — Deploy to Firebase Hosting

Install Firebase CLI if you do not already have it:

```bash
npm install -g firebase-tools
firebase login
firebase use --add
npm run build
firebase deploy --only hosting,firestore:rules
```

When `firebase use --add` runs, choose the Firebase project you made above. The build files go into `dist` and Firebase Hosting publishes them. The rules in `firestore.rules` protect each person's watchlist.

After deploying, Firebase will print a link such as:

`https://YOUR-PROJECT-ID.web.app`

**Replace the placeholder Live website line at the top of this README with your actual link.** Test the public site again after deploying. Firebase Authentication may require you to add any custom website domain to its **Authorized domains** list.

### Step 6 — Put the project on GitHub

Create a new repository on GitHub. In your project folder, run:

```bash
git init
git add .
git commit -m "Reelory final project"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
git push -u origin main
```

Replace the URL with your repository's actual GitHub URL. Check that your **README includes the live Firebase website link**. Submit your **GitHub repository URL** on Canvas for the N423 Final Project.

## Design choices

- Navy blue background with gold buttons
- Light text with clear labels
- Large buttons and readable forms
- Back buttons so users can return to the previous page
- One movie card per row on phones and more cards per row on larger screens
- Poster placeholders when TMDB does not provide an image

## Project files

- `index.html`: Main HTML page
- `src/main.js`: Screens, buttons, and forms
- `src/style.css`: Website styling
- `src/firebase.js`: Authentication and database operations
- `src/tmdb.js`: Movie search and streaming API calls
- `src/helpers.js`: Shared small functions
- `firestore.rules`: Security rules for the database
- `firebase.json`: Hosting and database-rules configuration
- `.env.example`: Blank configuration template
- `tests/helpers.test.mjs`: Automated tests for small functions

## Testing

Run the built-in code tests using:

```bash
npm test
```

Before submitting, also test the hosted website with actual Firebase and TMDB credentials. Automated code tests do not replace live database and API testing.

## Limits

- A guest session is a real **anonymous Firebase account**, but its data may be difficult to recover after logging out.
- TMDB's stream availability may not include every service or title and may vary by country.
- Arrival and departure dates are only shown when supplied by a data source. No dates are invented.
- The code does not include API keys or Firebase project IDs. You must connect your project before it can be deployed as a working final application.

## Credits

Movie and TV information and poster images: [The Movie Database (TMDB)](https://www.themoviedb.org/).

Streaming availability: JustWatch, through TMDB's watch-provider API.

This product uses the TMDB API but is not endorsed or certified by TMDB.
