/* eslint-disable @next/next/no-img-element */
export function Character({ src, alt, size = 260 }: { src: string; alt: string; size?: number }) {
  return (
    <div className="character" style={{ width: size }}>
      <div className="shadow" />
      <img src={src} alt={alt} />
    </div>
  );
}
