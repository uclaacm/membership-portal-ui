/**
 * @jest-environment jsdom
 */
import { act } from "react";
import { createRoot } from "react-dom/client";
import RsvpButton from "@/components/RsvpButton";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const inMs = ms => new Date(Date.now() + ms).toISOString();

describe("RsvpButton", () => {
  let container;
  let root;

  beforeEach(() => {
    jest.useFakeTimers();
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    jest.useRealTimers();
  });

  const render = ui => {
    act(() => root.render(ui));
    return container.querySelector("button");
  };

  const renderButton = props => render(<RsvpButton className="pill" going={false} onRsvp={() => {}} {...props} />);

  test("an upcoming event gets a live RSVP button", () => {
    const onRsvp = jest.fn();
    const event = { uuid: "a", startDate: inMs(60 * 60 * 1000) };
    const button = renderButton({ event, onRsvp });

    expect(button.getAttribute("aria-disabled")).toBeNull();
    expect(button.className).toBe("pill is-rsvp");
    act(() => button.click());
    expect(onRsvp).toHaveBeenCalledWith(event);
  });

  test.each([
    [false, "RSVP"],
    [true, "Going"],
  ])("a started event locks the button (going=%s)", (going, label) => {
    const onRsvp = jest.fn();
    const button = renderButton({ event: { uuid: "a", startDate: inMs(-60 * 1000) }, going, onRsvp });

    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(button.classList.contains("is-closed")).toBe(true);
    expect(button.getAttribute("title")).toMatch(/already started/);
    expect(button.textContent).toBe(label);
    act(() => button.click());
    expect(onRsvp).not.toHaveBeenCalled();
  });

  test("the button locks itself when the start time passes", () => {
    const button = renderButton({ event: { uuid: "a", startDate: inMs(5000) } });
    expect(button.getAttribute("aria-disabled")).toBeNull();

    act(() => jest.advanceTimersByTime(5001));
    expect(button.getAttribute("aria-disabled")).toBe("true");
  });

  test.each([
    ["open", 60 * 1000],
    ["closed", -60 * 1000],
  ])("a click on the %s button never reaches a parent onClick", (_, offset) => {
    const onParentClick = jest.fn();
    const button = render(
      <div onClick={onParentClick}>
        <RsvpButton className="pill" going={false} onRsvp={() => {}} event={{ uuid: "a", startDate: inMs(offset) }} />
      </div>
    );

    act(() => button.click());
    expect(onParentClick).not.toHaveBeenCalled();
  });
});
