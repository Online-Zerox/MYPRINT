export default function Reveal({ children, className = "", delay = 0, as = "div" }) {
  const Element = as;
  return (
    <Element
      data-reveal=""
      className={className}
      style={{ "--reveal-delay": `${delay}s` }}
    >
      {children}
    </Element>
  );
}
