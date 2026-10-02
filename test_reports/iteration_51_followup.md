# Iteration 51 — follow-up, 2026-10-02

Testing agent reported no functional defects. Its optional observation was a brief blank report tab before the HTML response arrived.

## Change
- Synchronously add a titled, accessible loading status (`fec-report-loading`) to the new report tab using DOM creation, never `document.write`.
- Preserve the successful Blob URL report/print flow.
- Add explicit test IDs to existing zone sidebar selection/delete/area/capacity controls.

## Browser verification on configured public preview
- Delayed `/api/fec/pdf` response deliberately by 1.8 seconds.
- PASS: `fec-report-loading` is visible while awaiting the response.
- PASS: tab navigates to Blob URL and renders `FEC Business Case` H1.
- PASS: customer presentation still opens.
- PASS: Escape returns to editor with the concept retained.
- No application dependencies installed or authentication changed.

Local Python runner did not have Playwright; verification was completed in the existing browser automation environment instead.