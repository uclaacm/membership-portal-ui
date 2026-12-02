import { act, fireEvent, render, screen } from "@testing-library/react";

import RsvpButton from "@/components/RsvpButton";

// RsvpButton locks once its event starts, matching the API. The "has it started?" rule itself is
// unit-tested in tests/unit/event-timing.tests.ts. These tests cover what only the component
// does: blocking clicks, not leaking clicks to the card around it, and locking itself live.

const MINUTE = 60 * 1000;
const startingIn = (ms: number) => ({ uuid: "a", startDate: new Date(Date.now() + ms).toISOString() });

function renderButton({ startsIn = MINUTE, going = false, onRsvp = jest.fn() } = {}) {
  const event = startingIn(startsIn);
  render(<RsvpButton className="pill" event={event} going={going} onRsvp={onRsvp} />);
  return { button: screen.getByRole("button"), event, onRsvp };
}

const isLocked = (button: HTMLElement) => button.getAttribute("aria-disabled") === "true";

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe("RsvpButton", () => {
  test("an upcoming event can be RSVPed to", () => {
    const { button, event, onRsvp } = renderButton({ startsIn: MINUTE });

    expect(isLocked(button)).toBe(false);
    fireEvent.click(button);
    expect(onRsvp).toHaveBeenCalledWith(event);
  });

  test.each([
    [false, "RSVP"],
    [true, "Going"],
  ])("a started event locks the button (going=%s)", (going, label) => {
    const { button, onRsvp } = renderButton({ startsIn: -MINUTE, going });

    expect(isLocked(button)).toBe(true);
    expect(button.textContent).toBe(label);
    expect(button.title).not.toBe("");
    fireEvent.click(button);
    expect(onRsvp).not.toHaveBeenCalled();
  });

  test("the button locks itself when the start time passes", () => {
    const { button } = renderButton({ startsIn: 5000 });
    expect(isLocked(button)).toBe(false);

    act(() => jest.advanceTimersByTime(5001));
    expect(isLocked(button)).toBe(true);
  });

  // Some event cards flip when clicked, so the button must not pass its clicks on to them.
  test.each([
    ["open", MINUTE],
    ["locked", -MINUTE],
  ])("a click on the %s button never reaches the card around it", (_state, startsIn) => {
    const onCardClick = jest.fn();
    render(
      <div onClick={onCardClick}>
        <RsvpButton className="pill" event={startingIn(startsIn)} going={false} onRsvp={() => {}} />
      </div>,
    );

    fireEvent.click(screen.getByRole("button"));
    expect(onCardClick).not.toHaveBeenCalled();
  });
});
