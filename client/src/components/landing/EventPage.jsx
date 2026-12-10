import { formatDate, formatTime } from '../../lib/format'
import { SECTION_COMPONENTS } from './Sections'

// Turn a YouTube link into an embeddable link.
function youtubeEmbed(url) {
  const match = (url || '').match(/(?:v=|youtu\.be\/|embed\/)([\w-]{11})/)
  return match ? `https://www.youtube.com/embed/${match[1]}` : null
}

// Does a section have anything to show? (empty sections are hidden)
function hasContent(section) {
  const data = section.data || {}
  if (data.items) return data.items.length > 0
  if (data.images) return data.images.length > 0
  return Boolean(data.text || data.email || data.phone || data.mapUrl)
}

// Draws the full public event page from `event.landing`.
// Used by: builder live preview, full preview, and the public page.
// `registration` = what to show in the "Register" area (the form, or a placeholder).
export default function EventPage({ event, registration }) {
  const landing = event.landing || {}
  const theme = { primary: '#4f46e5', background: '#ffffff', text: '#111827', font: 'Inter', ...landing.theme }
  const isModern = landing.template === 'modern'
  // Show only sections that are switched on AND have some content
  const visibleSections = (landing.sections || []).filter((s) => s.visible !== false && hasContent(s))
  const video = youtubeEmbed(event.videoUrl)

  const dateLine = `${formatDate(event.date)} · ${formatTime(event.startTime)} – ${formatTime(event.endTime)}`
  const placeLine = event.mode === 'online' ? 'Online event' : event.venue

  return (
    <div style={{ background: theme.background, color: theme.text, fontFamily: `"${theme.font}", sans-serif` }} className="min-h-full">
      {/* ---------- HERO ---------- */}
      {isModern ? (
        // Template 2: "Modern" -> text on the left, banner on the right
        <header className="mx-auto grid max-w-6xl items-center gap-8 px-5 py-12 md:grid-cols-2 md:py-20">
          <div>
            {event.logo && <img src={event.logo} alt="" className="mb-5 h-14 w-14 rounded-xl object-cover" />}
            <p className="mb-3 text-sm font-semibold uppercase tracking-wider" style={{ color: theme.primary }}>{event.category}</p>
            <h1 className="text-4xl font-bold leading-tight sm:text-5xl">{landing.heading || event.name}</h1>
            {landing.subheading && <p className="mt-4 text-lg opacity-80">{landing.subheading}</p>}
            <p className="mt-6 font-medium">{dateLine}</p>
            <p className="opacity-80">{placeLine}</p>
            <a href="#register" className="mt-8 inline-block rounded-lg px-6 py-3 font-semibold text-white" style={{ background: theme.primary }}>Register now</a>
          </div>
          <div className="aspect-video overflow-hidden rounded-2xl shadow-xl" style={{ background: theme.primary }}>
            {event.banner && <img src={event.banner} alt="" className="h-full w-full object-cover" />}
          </div>
        </header>
      ) : (
        // Template 1: "Classic" -> big banner background, centered text
        <header className="relative overflow-hidden text-white" style={{ background: theme.primary }}>
          {event.banner && <img src={event.banner} alt="" className="absolute inset-0 h-full w-full object-cover" />}
          <div className="absolute inset-0 bg-black/50" />
          <div className="relative mx-auto max-w-4xl px-5 py-20 text-center sm:py-28">
            {event.logo && <img src={event.logo} alt="" className="mx-auto mb-5 h-16 w-16 rounded-xl object-cover" />}
            <h1 className="text-4xl font-bold sm:text-6xl">{landing.heading || event.name}</h1>
            {landing.subheading && <p className="mx-auto mt-4 max-w-2xl text-lg opacity-90">{landing.subheading}</p>}
            <p className="mt-6 font-medium">{dateLine}</p>
            <p className="opacity-90">{placeLine}</p>
            <a href="#register" className="mt-8 inline-block rounded-lg bg-white px-6 py-3 font-semibold" style={{ color: theme.primary }}>Register now</a>
          </div>
        </header>
      )}

      {/* ---------- HIGHLIGHTS ---------- */}
      {landing.highlights?.length > 0 && (
        <div className="mx-auto flex max-w-5xl flex-wrap justify-center gap-3 px-5 pt-10">
          {landing.highlights.filter((h) => h.trim()).map((h, i) => (
            <span key={i} className="rounded-full px-4 py-2 text-sm font-medium" style={{ background: theme.primary + '1a', color: theme.primary }}>
              ✓ {h}
            </span>
          ))}
        </div>
      )}

      {/* ---------- SECTIONS (in the order the organizer chose) ---------- */}
      {visibleSections.map((section) => {
        const SectionComponent = SECTION_COMPONENTS[section.type]
        if (!SectionComponent) return null
        return (
          <section key={section.id} className="mx-auto max-w-5xl px-5 py-10 sm:py-14">
            <div className={isModern ? 'rounded-2xl p-6 shadow-sm sm:p-10' : ''} style={isModern ? { background: theme.primary + '0d' } : undefined}>
              <SectionComponent section={section} theme={theme} />
            </div>
          </section>
        )
      })}

      {/* ---------- VIDEO ---------- */}
      {video && (
        <section className="mx-auto max-w-4xl px-5 py-10">
          <div className="aspect-video overflow-hidden rounded-xl">
            <iframe src={video} title="Event video" className="h-full w-full" allowFullScreen />
          </div>
        </section>
      )}

      {/* ---------- REGISTRATION ---------- */}
      <section id="register" className="mx-auto max-w-2xl px-5 py-12 sm:py-16">
        <h2 className="mb-6 text-center text-2xl font-bold sm:text-3xl" style={{ color: theme.primary }}>Register</h2>
        {registration}
      </section>

      <footer className="py-8 text-center text-sm opacity-60">
        Organized by {event.organizerName} · Powered by EventHub
      </footer>
    </div>
  )
}
