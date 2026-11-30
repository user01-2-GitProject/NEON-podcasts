"use client";

import { useState, useRef } from "react";

const genres = [
  "All",
  "LIVE",
  "News",
  "Sports",
  "Tech",
  "Comedy",
  "Entertainment",
  "True Crime",
  "Global",
  "H&G",
  "History",
  "Business",
  "Culture",
  "Opinion",
];

export default function GenreCarousel({
  onSelect,
}: {
  onSelect?: (genre: string) => void;
}) {
  const [selected, setSelected] = useState("All");
  const trackRef = useRef<HTMLDivElement>(null);

  function pick(genre: string) {
    setSelected(genre);
    onSelect?.(genre);
  }

  return (
    <div className="genre-carousel" role="tablist" aria-label="Genre filter">
      <div className="genre-track" ref={trackRef}>
        {genres.map((g) => (
          <button
            key={g}
            role="tab"
            aria-selected={selected === g}
            className={`genre-chip${selected === g ? " genre-chip-active" : ""}${g === "LIVE" ? " genre-chip-live" : ""}`}
            onClick={() => pick(g)}
          >
            {g}
          </button>
        ))}
      </div>
    </div>
  );
}
