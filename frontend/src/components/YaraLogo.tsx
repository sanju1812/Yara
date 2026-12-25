"use client";

interface YaraLogoProps {
  variant?: "light" | "dark";
  showTagline?: boolean;
  size?: "sm" | "md" | "lg";
}

export function YaraLogo({
  variant = "light",
  size = "md",
}: YaraLogoProps) {
  if (size === "sm") {
    return (
      <div
        className={`inline-flex items-center gap-2 shrink-0 select-none ${
          variant === "dark" ? "bg-white rounded-xl px-2.5 py-1 shadow-sm" : ""
        }`}
      >
        <img
          src="/yara-logo-tight.png?v=2"
          alt="Yara — Your First Friend in India"
          className="h-9 w-auto object-contain"
        />
      </div>
    );
  }

  const heightClass = size === "lg" ? "h-14" : "h-11";

  return (
    <div
      className={`inline-flex items-center shrink-0 select-none ${
        variant === "dark" ? "bg-white rounded-2xl px-3 py-1.5 shadow-sm" : ""
      }`}
    >
      <img
        src="/yara-logo-tight.png?v=2"
        alt="Yara — Your First Friend in India"
        className={`${heightClass} w-auto object-contain`}
      />
    </div>
  );
}
