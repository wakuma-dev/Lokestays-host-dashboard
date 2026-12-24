# Lokestays Hosts
A modern host management platform built for Lokestays, an Ethiopian property rental marketplace. It provides property hosts with a centralized dashboard to manage properties, reservations, finances, analytics, and guest communication.
## Overview
Lokestays Hosts is the host-facing application of the Lokestays platform. It enables property owners to manage their rental activities through a dedicated dashboard.

The application focuses on providing a clean, responsive, and intuitive experience for managing property operations.

## Screenshots
### Homepage
![Lokestays Home Page](./screenshots/home.png)
### Properties
![Lokestays Properties](./screenshots/properties.png)
### Profile
![Lokestays Profile](./screenshots/profile.png)
### Business Details
![Lokestays HomePage](./screenshots/business-details.png)
## Features
- 📊 **Dashboard** — Overview of host activities and important metrics.
- 🏠 **Property Management** — Manage property listings and monitor their approval status.
- 📅 **Reservations** — Manage guest reservations.
- 📈 **Analytics** — Visualize property performance and growth.
- 💰 **Finance** — Access financial information.
- 💬 **Messages** — Manage guest communications.
- 🔔 **Notifications** — Stay informed about important activities.
- 👤 **Account Management** — Manage personal information and account preferences.
- ⚙️ **Settings** — Configure application preferences.
## Tech Stack
### Frontend
- **React 19**
- **Typescript**
- **Vite**
- **Tailwind CSS 4**
- **Base UI**
- **shadcn/ui**
### State Management & Data Fetching
- **Zustand**
- **Tanstack Query**
- **Tanstack Router**
- **Tanstack Form**
- **Tanstack Table**
### Backend Services
- **Firebase Authentication**
- **Cloud Firestore**
### UI & Visualization
- **Recharts**
- **Lucide React**
- **Motion**
- **React Leaflet**
- **Leaflet**
- **Geist Font**
### Validation & Testing
- **Zod**
- **Vitest**
- **React Testing Library**
- **JSDOM**
- **Oxlint**
## Project Structure
The project follows a feature-based architecture that separates application infrastructure, shared components, business logic, and routing.
```text
client/
└── src/
    ├── app/
    │   ├── provider/
    │   └── router/
    │
    ├── assets/
    │
    ├── components/
    │   ├── error/
    │   ├── navigation/
    │   ├── sidebar/
    │   └── ui/
    │
    ├── context/
    │
    ├── features/
    │   ├── analytics/
    │   ├── auth/
    │   ├── Business/
    │   ├── dashboard/
    │   ├── onboarding/
    │   ├── profile/
    │   └── properties/
    │
    ├── hooks/
    │
    ├── Layouts/
    │
    ├── lib/
    │   ├── cloudinary/
    │   └── firebase/
    │
    ├── pages/
    │
    ├── routes/
    │   ├── _auth/
    │   ├── _main/
    │   └── _onboarding/
    │
    ├── test/
    │
    ├── App.tsx
    ├── App.test.tsx
    ├── index.css
    ├── main.tsx
    └── routeTree.gen.ts
```
### Directory Overview

| Directory | Responsibility |
| :--- | :--- |
| `app/` | Application providers and router configuration |
| `assets/` | Static images and application assets |
| `components/` | Shared UI components and navigation |
| `context/` | React context providers |
| `features/` | Feature-specific components, APIs, queries, mutations, schemas, and types |
| `hooks/` | Reusable custom React hooks |
| `Layouts/` | Shared application layouts |
| `lib/` | Firebase, Cloudinary, and shared utilities |
| `pages/` | Page-level components |
| `routes/` | File-based routing and route definitions |
| `test/` | Shared testing resources |

### Getting Started
#### Prerequisites
Make sure you have the following installed:
- **Node.js**
- **npm**
- **Git**
#### Installation
Clone the repository:
```bash 
https://github.com/wakuma-dev/Lokestays-host-dashboard
```
Navigate to the host application directory:
```bash 
cd Lokestays/lokestays-host/client
```
Install 
```bash 
npm install
```
#### Environment Variables
Configure the Firebase environment variables required by the application.

Create a .env.local file in the project root and provide the Firebase configuration values expected by your Firebase initialization module.

Never commit private credentials or environment-specific secrets.
### Development Server
Start the development server:
```bash
npm run dev
```
Vite will start the local development server.
### Available Scripts
| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the development server |
| `npm run build` | Type-check and build the application |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run Oxlint |
| `npm run test` | Run tests |
| `npm run test:watch` | Run tests in watch mode |
| `npm run test:coverage` | Generate test coverage |
| `npm run deploy` | Deploy the production build using GitHub Pages |
### Project Architecture
The application follows a feature-oriented architecture to keep related components, business logic, and application functionality organized.

The architecture emphasizes:
- Separation of concerns.
- Reusable UI components.
- Centralized data fetching and caching.
- Schema-based runtime validation.
- Predictable state management.
- Maintainable and testable code.
### Testing
The project uses Vitest and React Testing Library for testing.

Run the test suite:
```bash 
npm run test
```
Run tests in watch mode:
```bash
npm run test:watch
```
Generate test coverage:
```bash
npm run test:coverage
```
### Build
Generate an optimized production build:
```bash
npm run build
```
The generated production files are available in the dist directory.
### Part of Lokestays
Lokestays Hosts is part of the Lokestays ecosystem, an Ethiopian property rental marketplace connecting property owners with guests.

<hr style="height: 1px; border: none; background-color: #30363d;" />

Built with React, TypeScript, and Firebase.