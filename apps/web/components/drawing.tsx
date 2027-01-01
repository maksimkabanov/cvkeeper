/** A drawing of what the text beside it says; decoration for a screen reader. */
export function Drawing({
  dark,
  children,
}: {
  dark?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      aria-hidden
      className={`min-w-0 rounded-3xl p-5 sm:p-8 ${dark ? "bg-pine" : "bg-mist"}`}
    >
      {children}
    </div>
  );
}
