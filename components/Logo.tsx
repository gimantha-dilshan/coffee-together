/** The two mugs. `heart` takes the text colour around it. */
export function Mugs({ className = "" }: { className?: string }) {
  const mug = (fill: string) => (
    <>
      <path d="M106 268H84a40 40 0 0 0 0 80h26" fill="none" stroke={fill} strokeWidth="26" />
      <path d="M100 232h148v124a60 60 0 0 1-60 60h-28a60 60 0 0 1-60-60z" fill={fill} />
    </>
  );
  return (
    <svg className={`mugs ${className}`} viewBox="24 84 464 340" aria-hidden="true">
      {mug("#ffc93c")}
      <g transform="matrix(-1 0 0 1 512 0)">{mug("#ff8f70")}</g>
      <path d="M256 196c-34-26-58-46-58-74a31 31 0 0 1 58-15 31 31 0 0 1 58 15c0 28-24 48-58 74z" fill="currentColor" />
    </svg>
  );
}

export default function Logo() {
  return <span className="logo"><Mugs />Coffee Together</span>;
}
