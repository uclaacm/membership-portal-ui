"use client";

import PropTypes from "prop-types";
import useHasStarted from "@/lib/hooks/useHasStarted";

const CLOSED_TITLE = "This event has already started, so RSVPs are closed.";

/**
 * RSVP / Going toggle that locks once the event starts, matching the API.
 *
 * Uses aria-disabled, not disabled: browsers disagree on whether clicks on a disabled button
 * reach its ancestors, and some cards flip on click.
 */
export default function RsvpButton({ event, going, onRsvp, className }) {
  const closed = useHasStarted(event.startDate);

  const handleClick = e => {
    e.stopPropagation();
    if (!closed) onRsvp(event);
  };

  return (
    <button
      type="button"
      className={`${className} ${going ? "is-going" : "is-rsvp"}${closed ? " is-closed" : ""}`}
      aria-disabled={closed || undefined}
      title={closed ? CLOSED_TITLE : undefined}
      onClick={handleClick}
    >
      {going ? "Going" : "RSVP"}
    </button>
  );
}

RsvpButton.propTypes = {
  event: PropTypes.object.isRequired,
  going: PropTypes.bool.isRequired,
  onRsvp: PropTypes.func.isRequired,
  /** The host card's pill class; is-rsvp / is-going / is-closed are appended. */
  className: PropTypes.string.isRequired,
};
