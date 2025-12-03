# Koby Workout Log

A mobile-friendly workout tracking application built with React, TypeScript, and Vite.

## Project Structure

This project was converted from a single `main.jsx` file into a full Vite + TypeScript project structure to ensure smooth deployment on Vercel.

- `src/App.tsx`: The main application logic (renamed from `main.jsx` and updated for TypeScript).
- `src/main.tsx`: The application entry point.
- `src/index.css`: Global styles and Tailwind CSS configuration.
- `vite.config.ts`: Vite configuration.
- `tailwind.config.js`: Tailwind CSS configuration.

## Getting Started

### Prerequisites

- Node.js (v18 or higher recommended)
- npm, yarn, or pnpm

### Installation

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the development server:
   ```bash
   npm run dev
   ```

3. Open your browser at `http://localhost:5173`.

## Deployment on Vercel

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. Log in to [Vercel](https://vercel.com) and click "Add New...".
3. Select "Project" and import your repository.
4. Vercel will automatically detect the Vite framework settings.
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build` (or `vite build`)
   - **Output Directory**: `dist`
5. Click **Deploy**.

## Features

- **12-Week Hypertrophy Program**: Built-in workout schedule.
- **Progress Tracking**: Track weights, reps, and notes for each set.
- **Data Persistence**: Automatically saves progress to `localStorage`.
- **CSV Export/Import**: Backup your data or migrate between devices.
- **Sweat Mode**: Visual effects for completed workouts!

