# Officer Creates an Event Test Plan

## Application Overview

A Hack officer can create an event from the `/events` page using the Create Event form. After the event is saved, a member can open `/events`, see that event, and RSVP.

This plan covers the officer-create path. It does not use `testData.createEvent()`, because the point of the test is the UI form.

## Test Scenarios

### 1. Officer creates an event a member can RSVP to

**Seed:** `tests/e2e/officer.seed.spec.ts`

Use a unique event title, the Hack committee, and a start/end time in the future so the event is upcoming and RSVP is open. Fill the other required form fields (location, check-in code, points, description) with synthetic values.

The officer and member sessions must not share cookies. After the officer creates the event, log in as the member in the same page by replacing the `token` cookie.

The steps form one journey, so they are one test. Each numbered step is a `test.step`.

#### 1.1. officer-creates-event-member-rsvps

**File:** `tests/e2e/events/officer-create-event.spec.ts`

**Steps:**
  1. Log in as the Hack officer and open `/events`.
    - expect: The Add event button is visible.
  2. Open the Create Event form, fill a unique title, Hack committee, a future date, and the other required fields, then submit.
    - expect: The form closes.
    - expect: The new event title is visible on `/events`.
  3. Log in as the member and open `/events`.
    - expect: The created event is visible.
    - expect: The created event has an RSVP button.
  4. Click RSVP on the created event.
    - expect: Its button changes to Going.
    - expect: The server accepts the RSVP.
  5. Reload the page.
    - expect: The created event's button still says Going.
