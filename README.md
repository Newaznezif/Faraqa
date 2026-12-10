# Faraqa — Cyber Monitoring Scheduler

Monthly cyber-monitoring duty roster generator. Built with Next.js, TypeScript and Tailwind-free CSS.

## Features
- Monthly day/night roster generation
- Configurable day/night staffing, including 3 or 4 night personnel per shift
- Individual weekly duty profiles: 5 day shifts, 3 day + 1 night, or 1 day + 2 nights
- Individual permission for up to two consecutive night shifts
- Individual unavailable weekdays, night eligibility and recovery safeguards
- Employee directory with gender, contact and address fields
- Leave and availability exclusions
- Responsible officer designation
- Printable/PDF-ready roster and CSV export
- Browser-local demo storage

## Run locally
`npm install && npm run dev`

## Important
This first release stores data in the current browser only. It is a functional prototype, not a shared multi-user personnel system. Do not enter sensitive staff contact data until authentication, database storage, access controls and backups are configured.
