# RSVP to an Upcoming Event Test Plan

## Application Overview

Members can RSVP to upcoming events from the event listing. The event card's RSVP button changes to Going when the member has RSVP'd, remains Going after a page reload, and can be clicked again to cancel the RSVP.

## Test Scenarios

### 1. Member RSVP

**Seed:** `tests/e2e/seed.spec.ts`

Create a unique event with `testData.createEvent`. Set `startDate` to a future date (for example,
24 hours from now) and `endDate` to a later future date (for example, 25 hours from now). Use that
event only; do not rely on demo events or another test.

The RSVP button flips before the server answers (an optimistic update), so after every click wait
for the server to accept that event's RSVP or cancellation before asserting or reloading.

The steps form one member journey, so they are one test. Each numbered step is a `test.step`, so
the report still shows which one failed.

#### 1.1. member-rsvps-keeps-it-and-cancels

**File:** `tests/e2e/events/rsvp.spec.ts`

**Steps:**
  1. Open `/events` directly (the home page lists the same events, so going through it makes it unclear which card was clicked).
    - expect: The created event is visible in the upcoming events list.
    - expect: The created event has an RSVP button.
  2. Click RSVP on the created event.
    - expect: Its button changes to Going.
    - expect: The server accepts the RSVP.
  3. Reload the page.
    - expect: The created event's button still says Going (it now comes from the server, not the click).
  4. Click Going on the created event.
    - expect: Its button changes back to RSVP.
    - expect: The server accepts the cancellation.
  5. Reload the page.
    - expect: The created event's button still says RSVP.
