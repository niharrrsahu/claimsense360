# ClaimSense 360 — 4-Member Team Work Division & Viva Guide

This guide divides the entire ClaimSense 360 project across **4 team members**. It maps directly to your **90/100 self-assessment** across all 4 evaluation milestones.

---

## 👥 Quick Team Overview

| Member | Designated Role | Primary Milestones Owned | Core Technologies |
| :--- | :--- | :--- | :--- |
| **Member 1 (You)** | **Full-Stack & Integration Lead** | Milestone 1 (Wireframes) & Milestone 4 (Working Demo) | Next.js 16, TypeScript, Tailwind, REST API Integration, JWT Auth |
| **Member 2** | **Backend Systems & Database Engineer** | Milestone 3 (Codebase Architecture & Frameworks) | FastAPI, PostgreSQL, SQLAlchemy, Pydantic v2, REST Endpoints |
| **Member 3** | **AI / ML & Computer Vision Engineer** | Milestone 2 (Idea Deck AI Stack) & ML Pipeline | XGBoost, TreeSHAP, YOLOv8 (Roboflow), NLP Deception Analysis |
| **Member 4** | **QA, Code Quality & DevOps Engineer** | Milestone 3 (Testing & NFRs) & Deployment | PyTest (17/17), Ruff, Radon, Mutmut (85.7%), Vercel Deployment |

---

## 1. Member 1 (You): Full-Stack & Integration Lead

### Your Core Responsibility:
You built the user-facing interface, designed the investigator user journey, and connected the frontend to the backend REST APIs.

### What you did (Proof of Work):
1. **Next.js 16 App Router UI**: Built the investigator dashboard (`/dashboard`), interactive KPI cards, claim intake wizard (`/claims/new`), and individual claim deep-dive page (`/claims/[id]`).
2. **End-to-End API Integration**: Handled `fetch` calls, JSON serialization, and error boundaries in `lib/api.ts` and `lib/server-data.ts`.
3. **Authentication & Session**: Built JWT token handling, login flow (`/login`), and role-based views for claims investigators.
4. **Hydration & SSR Optimization**: Fixed hydration mismatches and made the UI fully responsive with Tailwind CSS.

### Your Simple English Viva Script:
> **"Good morning Sir. I am the Full-Stack and Integration Lead.**
> **I developed the Next.js 16 frontend and connected it to the FastAPI backend.**
> **I built the claim intake wizard, investigator dashboard, and risk visualization UI.**
> **I also handled client-side state, JWT authentication, and API error handling."**

### How you justify your marks (Milestone 1: 18/20, Milestone 4: 18/20):
- **Why 18/20 in Milestone 1 (App Idea & Wireframe):**
  > *"Sir, we scored 18 because our UI maps 100% to a real insurance officer's workflow. We deducted 2 marks because we still need to add dark mode and mobile app wireframes."*
- **Why 18/20 in Milestone 4 (Working Demo):**
  > *"Our live web app runs smoothly on Vercel without crashes. We deducted 2 marks because we want to demonstrate more edge cases like bulk claim CSV upload."*

---

## 2. Member 2: Backend Systems & Database Engineer

### Core Responsibility:
Designing the modular backend, relational database schema, data validation, and core REST API architecture.

### What they did (Proof of Work):
1. **FastAPI Modular Architecture**: Organized backend into `routers/`, `services/`, `models/`, and `core/` following Clean Architecture and Separation of Concerns.
2. **PostgreSQL Database & ORM**: Designed relational schema for claims, fraud indicators, vehicle details, and audit logs using SQLAlchemy.
3. **Pydantic v2 Schemas**: Strict request/response validation ensuring bad payloads are rejected with HTTP 422 before reaching business logic.
4. **NFRs & Security**: Implemented CORS middleware, password hashing (`passlib`), rate limiting, and structured logging.

### Simple English Viva Script:
> **"Good morning Sir. I handled the Backend Architecture and Database design.**
> **I built the RESTful APIs using Python FastAPI and PostgreSQL.**
> **I created the Pydantic schemas for strict data validation and type safety.**
> **I implemented JWT security, database transactions, and optimized query latency to under 200 milliseconds."**

### How they justify their marks (Milestone 3 - Architecture & Frameworks: 18/20):
- **Why 18/20 in Codebase Architecture & Frameworks:**
  > *"Sir, we used FastAPI because it is asynchronous, lightweight, and automatically generates OpenAPI docs. We kept a clean modular structure. We deducted 2 marks because we plan to migrate from SQLite/PostgreSQL raw queries to full Alembic auto-migrations in Phase 2."*

---

## 3. Member 3: AI / ML & Computer Vision Engineer

### Core Responsibility:
Developing the multimodal AI engine — tabular fraud detection, SHAP explainability, damage computer vision, and NLP narrative analysis.

### What they did (Proof of Work):
1. **Tabular XGBoost Model**: Trained fraud detection classifier on 1,000 real Kaggle claims records (`insurance_claims_raw_kaggle.csv`).
2. **SHAP Explainability**: Implemented TreeSHAP to generate transparent feature importance waterfall values for every flagged claim (Explainable AI / XAI).
3. **Computer Vision (YOLOv8)**: Integrated Roboflow Curacel AI dataset (22 damage classes) with YOLOv8 to inspect car damage photos (dents, scratches, broken glass).
4. **NLP Narrative Analysis**: Text deception detection analyzing driver statements for vague timelines, defensive wording, and missing details.

### Simple English Viva Script:
> **"Good morning Sir. I developed the AI and Machine Learning pipeline.**
> **I trained an XGBoost model on 1,000 Kaggle insurance claim records.**
> **I implemented TreeSHAP so every fraud score explains exactly WHY it was flagged.**
> **I also integrated YOLOv8 for vehicle damage detection across 22 damage classes and NLP for narrative sentiment."**

### How they justify their marks (Milestone 2: 17/20):
- **Why 17/20 in Idea Deck Presentation:**
  > *"Sir, we clearly explained the multimodal AI architecture combining Tabular ML, Computer Vision, and NLP. We deducted 3 marks because our market sizing (TAM/SAM/SOM) was based on secondary industry reports rather than direct insurer partnership surveys."*

---

## 4. Member 4: QA, Testing, Code Quality & DevOps Engineer

### Core Responsibility:
Ensuring software quality, running test automation suites, static analysis, mutation testing, and production deployment.

### What they did (Proof of Work):
1. **PyTest Test Suite**: Created automated unit and integration tests (`tests/`) achieving **17/17 passing tests**.
2. **Code Quality & Linting**: Maintained clean code using **Ruff** (0 critical lint warnings) and checked cyclomatic complexity using **Radon** (maintained Grade A & B).
3. **Mutation Testing (Mutmut)**: Executed mutation testing on critical risk-scoring modules, achieving an **85.7% mutation score (killed mutants)**.
4. **DevOps & Cloud Deployment**: Configured frontend deployment on Vercel (`claimsense360.vercel.app`), environment variables, and build pipelines.

### Simple English Viva Script:
> **"Good morning Sir. I managed Quality Assurance, Testing, and Deployment.**
> **I wrote the PyTest suite where all 17 out of 17 tests passed successfully.**
> **I verified code quality using Ruff and Radon, maintaining Grade A complexity.**
> **I performed mutation testing using Mutmut with an 85.7% kill rate, and managed the Vercel deployment."**

### How they justify their marks (Milestone 3 - Testing & NFRs: 19/20):
- **Why 19/20 in Code Quality & NFRs:**
  > *"Sir, our tests verify real business logic, not just mock coverage — proven by our 85.7% mutation killing score. We achieved zero high-severity vulnerabilities. We deducted 1 mark because mutation tests were focused on core risk calculations rather than 100% of the entire codebase."*

---

## 🔄 Cross-Questioning Defense: If Sir asks "Prove you worked together!"

If Sir asks: *"How did you four collaborate and work together as a team?"*

**Any Member Can Answer (Simple English):**
> **"Sir, we maintained a single GitHub repository (`niharrrsahu/claimsense360`).**
> **We defined the API contract first using Pydantic schemas and Swagger docs.**
> **While the backend and ML pipeline were being trained in Python, the frontend was built in Next.js.**
> **We integrated via REST endpoints, ran PyTest automated tests, and deployed to Vercel."**
