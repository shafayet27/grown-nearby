// Shown where a listing has no photo yet. Plain and calm, with no icons or emoji.
export default function PhotoPlaceholder({ label = "Photo coming soon" }: { label?: string }) {
  return (
    <div className="grid h-full w-full place-items-center bg-gradient-to-br from-green-100 via-green-50 to-white p-2 text-center text-sm font-medium text-green-900/50">
      {label}
    </div>
  );
}
