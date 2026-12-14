# InfiDental — Next.js

A browser-only dental practice demo built with the Next.js App Router, TypeScript, React, and the original InfiDental JavaScript modules. It does not need database credentials, API keys or environment files.

## Start locally

Use Node.js 22 or 24 with npm. Extract the archive, open a terminal inside the folder containing package.json, then run

```sh
npm ci
npm run dev
```

Open http://localhost:3000 in your browser. If that port is occupied, use the address printed by Next.js. To stop, press Ctrl+C.

## Build for static hosting

```sh
npm run build
npm start
```

The production build outputs static files to out/. Deploy the contents at the root of a static website. The start command serves that build locally. You can run npm run typecheck after the first build or dev session.

## Edit the source

- app/page.tsx loads the client-only workspace. app/layout.tsx imports the styles under app/styles.
- components/Practice.tsx mounts the workspace. Navigation.tsx contains the React sidebar, header, date filters and dashboard actions.
- components/client.ts loads the JavaScript modules in order. public/practice/bridge.js connects those modules to React. The module scripts share one browser scope, so keep their loading order. Refresh the browser after modifying public scripts.
- public/practice/app.js contains scheduling, patient records, charting and settings. practice.js contains billing, reports, dashboard data and follow-ups.
- public/practice/booking.js handles patient and service autocomplete, new services, and split payments.
- public/practice/rx.js and visits.js handle prescriptions, PDF generation, handwriting, uploads and patient selection.
- Icons, the Inter font and their notices are bundled. The optional tools/icons.cjs generator uses lucide and is not required to run or build the application.

## Try a booking

Search for Priya Kapoor or ID 1002, choose Consultation, set the price to ₹300 and enter ₹200 in cash. Click Add more payment to fill the remaining ₹100 as UPI. Save the appointment and check Payments.

## Demo limits

Use fictional data only. This frontend stores changes in the current tab and resets on refresh. Downloads you save remain on your device. It has no database, server actions, real payment processing, live communication or clinical prescribing service. Prescription PDFs are marked as demos.
# dental-infi-new
