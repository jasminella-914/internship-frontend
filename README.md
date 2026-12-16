# Internship Monitoring and Management System (IMMS) – Frontend

CCC 181 final project, BSIT 3-B, CBIT, MSU at Naawan.
Frontend only (React + Vite) with mock data aligned to our SRS v1.0.0.

- **Live (Vercel):** https://internship-frontend-smoky.vercel.app/ 
- **Members:** Norjane B. Lentija, Jessanie L. Sacabin, Daniela Rose J. Suico

## Demo accounts (mock data only)

Password for every demo account: `Demo@1234`

| Role | Email |
|---|---|
| College Internship Coordinator (BSIT) | coord.it@msun-demo.edu.ph |
| Department Chairperson (BSIT) | chair.it@msun-demo.edu.ph |
| OVCAA Administrator | ovcaa@msun-demo.edu.ph |
| OVCSAS Administrator | ovcsas@msun-demo.edu.ph |
| Student (ongoing) | angela.lim@msun-demo.edu.ph |
| Student (pending clearance) | rafael.degracia@msun-demo.edu.ph |
| Student (no HTE yet) | juan.cruz@msun-demo.edu.ph |
| Student (grade released, locked) | mark.ybanez@msun-demo.edu.ph |
| HTE Supervisor | joshua.reyes@example.com |

HTE supervisor activation demo: open `/activate/demo-activate-123`.
Changes are saved in the browser (localStorage). Use **Reset demo data** in the sidebar to start over.

## Run locally

```bash
npm ci
npm run dev
```

Open http://localhost:5173

## Run with Docker

1. Install Docker Desktop and make sure it is running (Engine running).
2. Run: `docker compose up --build -d`
3. Open: http://localhost:8080
4. Stop: `docker compose down`

Without Compose:

```bash
docker build -t ccc181-final:1.0 .
docker run -d --name ccc181-final -p 8080:80 ccc181-final:1.0
```

## Deployment

- **Live link (Vercel production):** https://internship-frontend-smoky.vercel.app
- **GitHub repository:** https://github.com/jasminella-914/internship-frontend
- **CI:** GitHub Actions (`.github/workflows/ci.yml`) runs `npm ci`, lint, tests (if any), and `npm run build` on every push and pull request to `main`.
- **CD:** Vercel is connected to this repository. Every pull request gets a preview link; every merge to `main` deploys to production automatically.
- `vercel.json` rewrites all routes to `index.html`, so refreshing an inner page does not give a 404.
- **Environment variables:** none. This project uses mock data only; no `.env` or secrets are committed.
- **Rollback:** Vercel → Project → Deployments → pick an earlier Ready deployment → ⋯ → Instant Rollback / Promote to Production.

### Run the project locally

1. Install Node.js 22 LTS.
2. Clone the repository and install dependencies:
   ```bash
   git clone https://github.com/jasminella-914/internship-frontend.git
   cd internship-frontend
   npm ci
   ```
3. Start the dev server: `npm run dev`
4. Open http://localhost:5173

## Project structure

```
src/
  data/mockData.js        sample records (SRS 8.2 table and field names)
  context/                data store, mock login, toast messages
  utils/                  helper functions (hours, grade, MOA flag) and table joins
  components/             shared UI (layout, tables, modals, review screens)
  pages/<role>/           screens for each of the six roles
```
