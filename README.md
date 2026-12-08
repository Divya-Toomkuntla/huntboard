# HuntBoard

Track your job hunt on a board. Add jobs, move them between Wishlist, Applied, Interview, Offer and Rejected, and see which follow-ups are due today.

## Tech
- **Backend:** Node.js, Express, MongoDB (Mongoose), JWT login, bcrypt, Helmet, rate limiting
- **Front end:** React (Vite)
- **Deployment:** Render (API), Vercel (React), MongoDB Atlas (database)

## Rules built into the API
- Every application belongs to one user, and every query filters by that user, so nobody can see another person's jobs.
- Moving a job to **Applied** fills in today's date if the applied date is empty.
- Moving a job to **Offer** or **Rejected** clears its follow-up date.
- A follow-up date cannot be before the applied date. Dates are stored as text like `2026-12-08`, so time zones cannot shift a day.
- Only `http` and `https` job links are accepted.
- Login attempts are limited to slow down password guessing.

## Run it
```
cd backend
cp .env.example .env     # then edit .env
npm install
npm test                 # unit tests for the rules
npm run dev
```
```
cd frontend
cp .env.example .env
npm install
npm run dev
```

## API
| Method | Path | What it does |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | Create an account, log in |
| GET | /api/auth/me | Who am I (checks the token) |
| GET | /api/applications | List my jobs |
| GET | /api/applications/stats?today=YYYY-MM-DD | Counts by status, follow-ups due |
| POST | /api/applications | Add a job |
| PUT | /api/applications/:id | Change a job |
| PATCH | /api/applications/:id/status | Move to another column |
| DELETE | /api/applications/:id | Delete a job |
