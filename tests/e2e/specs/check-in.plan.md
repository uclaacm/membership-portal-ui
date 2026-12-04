# Member Event Check-in Test Plan

## Application Overview

Members check in to an event that is happening now by entering its attendance code. There are two
places to do it: the "Event check-in" card on `/home`, and the Check in button on `/events`, which
opens an "Event check-in" dialog. A correct code awards the event's attendance points, which show in
the "Your progress" card on `/home` as `<points> pts · Level <n>`. A wrong code shows "Oh no! That
code didn't work." and awards nothing. Entering a code for an event the member already attended
shows "You have already attended this event!".

## Test Scenarios

### 1. Check in from the home page

**Seed:** `tests/e2e/seed.spec.ts`

Each test creates its own event with `testData.createEvent()`. Its defaults make the event happen
right now with a unique attendance code worth 10 points. Use that event only.

The member is shared by every test and keeps the points from earlier runs, so never assert an exact
total. Read the points before checking in and assert the difference.

Check the progress card right after checking in (it should update without a reload), then reload
to confirm the server kept the points.

#### 1.1. member-checks-in-with-correct-code

**File:** `tests/e2e/check-in/check-in.spec.ts`

**Steps:**
  1. Open `/home` with a fake clock installed and note the points in the progress card.
  2. Enter the event's attendance code in the check-in card and click Check in.
    - expect: The status "Checked in — 10 points awarded." is shown.
    - expect: The code field is cleared.
    - expect: Without a reload, the points went up by exactly the event's attendance points.
  3. Enter the same code again and click Check in.
    - expect: The alert "You have already attended this event!" is shown.
  4. Let 5.5 seconds pass on the clock.
    - expect: The alert is still shown (the first success message's timer must not clear it).
  5. Reload the page.
    - expect: The points did not change again.

#### 1.2. wrong-code-is-rejected

**File:** `tests/e2e/check-in/check-in.spec.ts`

**Steps:**
  1. Open `/home` and note the points in the progress card.
  2. Enter a code that matches no event and click Check in.
    - expect: The alert "Oh no! That code didn't work." is shown.
  3. Reload the page.
    - expect: The points did not change.
  4. Enter the created event's correct code and click Check in.
    - expect: "Checked in — 10 points awarded." is shown, which proves the wrong code did not check
      the member in.

### 2. Check in from the events page

**Seed:** `tests/e2e/seed.spec.ts`

#### 2.1. member-checks-in-from-events-page

**File:** `tests/e2e/check-in/check-in.spec.ts`

**Steps:**
  1. Open `/events` and click Check in.
    - expect: The "Event check-in" dialog opens, and its Check in button is disabled while the code
      field is empty.
  2. Enter a code that matches no event and click Check in.
    - expect: The dialog shows the alert "Oh no! That code didn't work."
  3. Replace it with the event's attendance code and click Check in.
    - expect: The dialog shows "Checked in — 10 points added."
  4. Open `/home`.
    - expect: The points went up by exactly the event's attendance points.
