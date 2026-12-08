// One small component per landing page section type.
// Each gets `section` (title + data) and `theme` (colors).

function SectionTitle({ children, theme }) {
  return (
    <h2 className="mb-6 text-2xl font-bold sm:text-3xl" style={{ color: theme.primary }}>
      {children}
    </h2>
  )
}

function About({ section, theme }) {
  return (
    <div>
      <SectionTitle theme={theme}>{section.title}</SectionTitle>
      <p className="whitespace-pre-line leading-relaxed opacity-90">{section.data.text}</p>
    </div>
  )
}

function Schedule({ section, theme }) {
  const items = section.data.items || []
  return (
    <div>
      <SectionTitle theme={theme}>{section.title}</SectionTitle>
      <ol className="space-y-4 border-l-2 pl-6" style={{ borderColor: theme.primary }}>
        {items.map((item, i) => (
          <li key={i}>
            <p className="text-sm font-semibold" style={{ color: theme.primary }}>{item.time}</p>
            <p className="font-medium">{item.title}</p>
            {item.description && <p className="text-sm opacity-80">{item.description}</p>}
          </li>
        ))}
      </ol>
    </div>
  )
}

function Speakers({ section, theme }) {
  const items = section.data.items || []
  return (
    <div>
      <SectionTitle theme={theme}>{section.title}</SectionTitle>
      <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((person, i) => (
          <div key={i} className="text-center">
            <div className="mx-auto mb-3 h-24 w-24 overflow-hidden rounded-full" style={{ background: theme.primary + '22' }}>
              {person.photo && <img src={person.photo} alt={person.name} className="h-full w-full object-cover" />}
            </div>
            <p className="font-semibold">{person.name}</p>
            <p className="text-sm opacity-70">{person.role}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

function Sponsors({ section, theme }) {
  const items = section.data.items || []
  return (
    <div>
      <SectionTitle theme={theme}>{section.title}</SectionTitle>
      <div className="flex flex-wrap items-center gap-6">
        {items.map((sponsor, i) => (
          <a key={i} href={sponsor.url || undefined} target="_blank" rel="noreferrer" className="flex h-20 min-w-32 items-center justify-center rounded-lg border px-4" style={{ borderColor: theme.primary + '33' }}>
            {sponsor.logo ? <img src={sponsor.logo} alt={sponsor.name} className="max-h-14 max-w-36 object-contain" /> : <span className="font-semibold">{sponsor.name}</span>}
          </a>
        ))}
      </div>
    </div>
  )
}

function Venue({ section, theme }) {
  return (
    <div>
      <SectionTitle theme={theme}>{section.title}</SectionTitle>
      <p className="whitespace-pre-line opacity-90">{section.data.text}</p>
      {section.data.mapUrl && (
        <a href={section.data.mapUrl} target="_blank" rel="noreferrer" className="mt-3 inline-block font-medium underline" style={{ color: theme.primary }}>
          Open in Google Maps →
        </a>
      )}
    </div>
  )
}

function Faqs({ section, theme }) {
  const items = section.data.items || []
  return (
    <div>
      <SectionTitle theme={theme}>{section.title}</SectionTitle>
      <div className="space-y-3">
        {items.map((faq, i) => (
          <details key={i} className="rounded-lg border p-4" style={{ borderColor: theme.primary + '33' }}>
            <summary className="cursor-pointer font-medium">{faq.question}</summary>
            <p className="mt-2 text-sm opacity-80">{faq.answer}</p>
          </details>
        ))}
      </div>
    </div>
  )
}

function Contact({ section, theme }) {
  return (
    <div>
      <SectionTitle theme={theme}>{section.title}</SectionTitle>
      {section.data.email && <p>Email: <a href={`mailto:${section.data.email}`} style={{ color: theme.primary }}>{section.data.email}</a></p>}
      {section.data.phone && <p>Phone: <a href={`tel:${section.data.phone}`} style={{ color: theme.primary }}>{section.data.phone}</a></p>}
    </div>
  )
}

function Gallery({ section, theme }) {
  const images = section.data.images || []
  return (
    <div>
      <SectionTitle theme={theme}>{section.title}</SectionTitle>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {images.map((url) => <img key={url} src={url} alt="" className="aspect-square w-full rounded-lg object-cover" />)}
      </div>
    </div>
  )
}

// Which component draws which section type.
export const SECTION_COMPONENTS = {
  about: About,
  schedule: Schedule,
  speakers: Speakers,
  sponsors: Sponsors,
  venue: Venue,
  faqs: Faqs,
  contact: Contact,
  gallery: Gallery,
}
