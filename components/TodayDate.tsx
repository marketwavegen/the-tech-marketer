"use client";
// Today's date for the utility bar. Rendered in the browser so pages stay fully cacheable.
import { useEffect, useState } from "react";

export default function TodayDate() {
  const [d, setD] = useState("");
  useEffect(() => {
    setD(new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }));
  }, []);
  return <span suppressHydrationWarning>{d}</span>;
}
