// A low-resolution landscape rendered at integer pixel coordinates.
export function Landscape() {
  const rows = [
    [64, 16, "#664ba3", 0],
    [77, 17, "#443988", 23],
    [89, 12, "#29245d", 52],
    [101, 10, "#141530", 36],
  ] as const;
  return (
    <svg
      className="landscape"
      viewBox="0 0 480 110"
      preserveAspectRatio="xMaxYMid slice"
      aria-hidden="true"
      shapeRendering="crispEdges"
    >
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          {["#272259", "#8449bd", "#ef75ac", "#ffae81"].map((color, i) => (
            <stop key={color} offset={i / 4} stopColor={color} />
          ))}
        </linearGradient>
        <radialGradient id="light">
          <stop stopColor="#ffb268" />
          <stop offset="1" stopColor="#ff8b68" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path fill="url(#sky)" d="M0 0h480v110H0z" />
      <circle cx="365" cy="48" r="60" fill="url(#light)" />
      {Array.from({ length: 55 }, (_, i) => (
        <rect
          key={i}
          x={(i * 79) % 480}
          y={(i * i) % 37}
          width="1"
          height="1"
          fill="#ffefcf"
          opacity={i % 3 ? 0.5 : 1}
        />
      ))}
      <path
        fill="#fff2b7"
        d="M355 26h20v2h5v3h4v5h3v6h1v15h-2v5h-4v5h-34v-5h-4v-5h-2V42h1v-6h3v-5h4v-3h5z"
      />
      <path
        fill="#ff998d"
        d="M325 46h38v1h-38zm41 5h42v2h-42zm-38 5h70v2h-70z"
      />
      <path
        fill="#f69dba"
        opacity=".7"
        d="M404 33h15v-2h5v-2h17v3h20v2h-57zM241 39h25v-3h19v-2h9v4h16v2h-69z"
      />
      {rows.map(([base, amp, color, phase], i) => {
        const height = (x: number) =>
          Math.round(
            base +
              amp *
                (0.65 * Math.sin((x + phase) / 16) +
                  0.28 * Math.sin((x + phase) / 6) +
                  0.08 * Math.sin(x * 3)) -
              (i === 2 && x > 396 ? 16 : 0),
          );
        return (
          <g key={color} fill={color}>
            <path
              d={
                "M0 110" +
                Array.from(
                  { length: 240 },
                  (_, j) => "V" + height(j * 2) + "h2",
                ).join("") +
                "V110Z"
              }
            />
            {i > 1 &&
              Array.from({ length: 82 }, (_, j) => {
                const x = j * 6 + i * 2;
                return (
                  <path
                    key={x}
                    transform={
                      "translate(" +
                      x +
                      " " +
                      (height(x) + 4) +
                      ") scale(" +
                      (0.35 + ((j * j) % 13) / 12) +
                      ")"
                    }
                    d="M0 0v-5h-5l4-6h-2l3-8 3 8H1l4 6H1v5z"
                  />
                );
              })}
          </g>
        );
      })}
      <g fill="#181733" transform="translate(420 27)">
        <path d="M0 0h1v8h-1zM-12 15l12-8 12 8zm3 0H9v9h4v2H8l5 40h-3L5 26H-5l-5 40h-3l5-40h-5v-2h4z" />
        <path
          stroke="#181733"
          fill="none"
          strokeWidth="2"
          d="M-7 28l16 17-19 16M7 28L-9 45l19 16"
        />
        <path fill="#ffbc78" d="M-7 16h4v5h-4zm5 0h4v5h-4zm5 0h4v5H3z" />
      </g>
    </svg>
  );
}
