export default function CluboraMark() {
  return (
    <svg viewBox="0 0 40 40" width="36" height="36" aria-hidden="true" fill="currentColor">
      {Array.from({ length: 10 }, (_, i) => (
        <path key={i} transform={`rotate(${36 * i} 20 20)`} d="M20 14C13 12 13 4 20 0C18 5 24 9 20 14Z" />
      ))}
    </svg>
  );
}
