import { type CSSProperties, useEffect, useState } from "react";
import cabanaImage from "../assets/cabana.png";
import chaletImage from "../assets/houseChimney.png";
import emptyImage from "../assets/parchmentBasic.png";
import poolImage from "../assets/pool.png";
import { ApiError, bookCabana, getMap, type Cabana, type ResortMap } from "./api.ts";
import { BookingForm } from "./BookingForm.tsx";
import { pathTile } from "./pathTile.ts";

// Cabanas (W) are buttons and path images (#) depend on their neighbors, so both are drawn separately.
const tiles: Record<string, { name: string; image?: string }> = {
  "#": { name: "Path" },
  p: { name: "Pool", image: poolImage },
  c: { name: "Chalet", image: chaletImage },
  ".": { name: "Empty", image: emptyImage },
};

export function App() {
  const [map, setMap] = useState<ResortMap>();
  const [selected, setSelected] = useState<Cabana>();
  const [message, setMessage] = useState("");
  const [formError, setFormError] = useState("");

  useEffect(() => {
    getMap().then(setMap);
  }, []);

  if (!map) return <p>Loading map…</p>;

  function select(cabana: Cabana) {
    setSelected(cabana.available ? cabana : undefined);
    setFormError("");
    setMessage(cabana.available ? "" : `Cabana ${cabana.id} is not available.`);
  }

  async function book(cabanaId: string, room: string, guestName: string) {
    let booking;
    try {
      booking = await bookCabana({ cabanaId, room, guestName });
    } catch (error) {
      if (error instanceof ApiError && error.code === "CABANA_UNAVAILABLE") {
        // Someone else got there first: close the form and show the map as it is now.
        setSelected(undefined);
        setMessage(`Cabana ${cabanaId} is not available.`);
        setMap(await getMap());
        return;
      }
      setFormError(error instanceof ApiError ? error.message : "Something went wrong. Please try again.");
      return;
    }
    setSelected(undefined);
    setMessage(`Cabana ${booking.cabanaId} is booked for ${booking.guestName}.`);
    setMap(await getMap());
  }

  const cabanaAt = (row: number, col: number) => map.cabanas.find((c) => c.row === row && c.col === col);

  return (
    <main>
      <h1>Resort Map</h1>
      <div role="table" aria-label="Resort map" className="map" style={{ "--columns": map.width } as CSSProperties}>
        {map.rows.map((line, row) => (
          <div role="row" key={row}>
            {[...line].map((tile, col) => {
              const cabana = cabanaAt(row, col);
              if (cabana) {
                return (
                  <div role="cell" key={col}>
                    <button
                      type="button"
                      className={cabana.available ? "cabana" : "cabana booked"}
                      aria-label={`Cabana ${cabana.id}, ${cabana.available ? "available" : "booked"}`}
                      onClick={() => select(cabana)}
                    >
                      <img src={cabanaImage} alt="" />
                    </button>
                  </div>
                );
              }
              return (
                <div role="cell" key={col} aria-label={tiles[tile].name}>
                  {tile === "#" ? <PathImage rows={map.rows} row={row} col={col} /> : <img src={tiles[tile].image} alt="" />}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <div className="panel">
        <p role="status">{message}</p>
        {selected && (
          <BookingForm
            key={selected.id}
            cabana={selected}
            error={formError}
            onBook={(room, guestName) => book(selected.id, room, guestName)}
          />
        )}
      </div>
    </main>
  );
}

function PathImage({ rows, row, col }: { rows: string[]; row: number; col: number }) {
  const { image, rotation } = pathTile(rows, row, col);
  return <img src={image} alt="" style={rotation ? { transform: `rotate(${rotation}deg)` } : undefined} />;
}
