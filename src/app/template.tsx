/**
 * Re-mounts on navigation between top-level sections and fades the new page in.
 * Opacity-only on purpose: a transform here would break `position: fixed`
 * children (sticky navbars, dialogs, floating buttons).
 */
export default function RootTemplate({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="animate-fade-in">{children}</div>;
}
