import { useState } from "react";
import logoImg from "../../assets/wmsu-logo.jpg";

export function Logo({ big }) {
  const [bad, setBad] = useState(false);
  if (bad) return <div className="mark">W</div>;
  return (
    <img
      className={`logo ${big ? "big" : ""}`}
      src={logoImg}
      alt="Campus Serve logo"
      width={big ? 72 : 48}
      height={big ? 72 : 48}
      onError={() => setBad(true)}
    />
  );
}
