export default function ArtworkAvailability({ available }: { available: boolean }) {
  return (
    <span className="artwork-availability">
      <span className={`availability-dot${available ? "" : " availability-dot-unavailable"}`} aria-hidden="true" />
      {available ? "Disponibil" : "Indisponibil"}
    </span>
  );
}
