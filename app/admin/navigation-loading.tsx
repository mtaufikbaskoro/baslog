"use client";

import { useLinkStatus } from "next/link";

export default function NavigationLoading() {
  const { pending } = useLinkStatus();

  return (
    <span
      aria-hidden="true"
      className={`ml-auto size-3 shrink-0 rounded-full border-2 border-current border-r-transparent transition-opacity motion-safe:animate-spin ${pending ? "opacity-70" : "opacity-0"}`}
    />
  );
}
