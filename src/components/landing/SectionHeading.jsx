export default function SectionHeading({ eyebrow, title, description, centered = true, light = false }) {
  return (
    <header className={`mb-10 ${centered ? "mx-auto text-center" : "text-left"} max-w-2xl`}>
      {eyebrow && (
        <p className={`mb-3 text-xs font-bold uppercase tracking-[0.18em] ${light ? "text-white/75" : "text-brand-violet"}`}>
          {eyebrow}
        </p>
      )}
      <h2 className={`mb-3 font-display text-3xl font-bold tracking-[-0.045em] sm:text-4xl ${light ? "text-white" : "text-brand-navy"}`}>
        {title}
      </h2>
      {description && <p className={`m-0 text-sm leading-7 sm:text-base ${light ? "text-white/75" : "text-slate-600"}`}>{description}</p>}
    </header>
  );
}
