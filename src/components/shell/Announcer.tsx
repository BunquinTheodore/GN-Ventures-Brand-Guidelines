"use client";

import { useEffect, useState } from "react";
import { onAnnounce } from "@/lib/announce";

/** The one spoken status line for copying and downloading. Mounted once by AppShell. */
export default function Announcer() {
  const [text, setText] = useState("");
  useEffect(() => onAnnounce(setText), []);
  return <p role="status" className="sr-only">{text}</p>;
}
