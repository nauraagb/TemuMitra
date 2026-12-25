"use client";

import { useEffect, useState } from "react";

type Props = {
  value: number;
  className?: string;
  durationMs?: number;
};

/**
 * Menampilkan angka statistik dengan animasi scramble/roll singkat saat awal dimuat,
 * lalu berhenti tepat di angka asli dari server.
 */
export default function AnimatedMetricNumber({
  value,
  className = "",
  durationMs = 1000,
}: Props) {
  const [displayValue, setDisplayValue] = useState<number>(value);
  const [animating, setAnimating] = useState<boolean>(true);

  useEffect(() => {
    const startTime = Date.now();
    const maxRandom = Math.max(9, value + 15);

    const intervalId = setInterval(() => {
      const elapsed = Date.now() - startTime;
      if (elapsed >= durationMs) {
        setDisplayValue(value);
        setAnimating(false);
        clearInterval(intervalId);
        return;
      }

      setDisplayValue(Math.floor(Math.random() * maxRandom));
    }, 55);

    return () => clearInterval(intervalId);
  }, [value, durationMs]);

  return (
    <span
      className={`${className} tabular-nums transition-opacity duration-200 ${
        animating ? "opacity-75" : "opacity-100"
      }`}
    >
      {displayValue}
    </span>
  );
}
