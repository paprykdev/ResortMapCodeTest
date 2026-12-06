import type { FormEvent } from "react";
import type { Cabana } from "./api.ts";

type Props = { cabana: Cabana; error: string; onBook: (room: string, guestName: string) => void };

export function BookingForm({ cabana, error, onBook }: Props) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    onBook(String(fields.get("room")), String(fields.get("guestName")));
  }

  return (
    <form aria-label={`Book cabana ${cabana.id}`} onSubmit={submit}>
      <h2>Book cabana {cabana.id}</h2>
      <label>
        Room number
        <input name="room" />
      </label>
      <label>
        Guest name
        <input name="guestName" />
      </label>
      {error && <p role="alert">{error}</p>}
      <button type="submit">Book</button>
    </form>
  );
}
