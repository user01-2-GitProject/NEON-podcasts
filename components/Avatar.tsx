// Profile picture or, without one, the first letter of the name. A plain <img>
// (not next/image) so uploaded GIFs reach the browser untouched and animate.
export default function Avatar({ name, url, size = 36 }: { name: string; url: string | null; size?: number }) {
  const style = { width: size, height: size, fontSize: Math.round(size * 0.45) };
  if (url) {
    return <img className="avatar" src={url} alt="" width={size} height={size} style={style} />;
  }
  return (
    <span className="avatar avatar-fallback" style={style} aria-hidden="true">
      {(name.trim()[0] || "?").toUpperCase()}
    </span>
  );
}
