/** Rejoué à chaque changement de page : fondu d'entrée. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-in">{children}</div>;
}
