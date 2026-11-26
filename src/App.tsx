import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  CalendarBlank,
  CheckCircle,
  Clock,
  Globe,
  HandHeart,
  Leaf,
  Scissors,
  Sparkle,
  Star,
  User,
} from '@phosphor-icons/react'
import { loadLang, loadStored, saveStored, translate, uid, type Lang } from './lib/i18n'

type Step = 1 | 2 | 3 | 4

interface Service {
  id: string
  nameKey: string
  descKey: string
  minutes: number
  price: number
}

interface Booking {
  id: string
  ref: string
  serviceId: string
  staff: string
  date: string
  slot: string
  name: string
  phone: string
  email: string
  createdAt: number
}

const SERVICES: Service[] = [
  { id: 'haircut', nameKey: 'svcHaircut', descKey: 'svcDescHaircut', minutes: 45, price: 249.5 },
  { id: 'facial', nameKey: 'svcFacial', descKey: 'svcDescFacial', minutes: 60, price: 389.75 },
  { id: 'massage', nameKey: 'svcMassage', descKey: 'svcDescMassage', minutes: 50, price: 429.25 },
  { id: 'consult', nameKey: 'svcConsult', descKey: 'svcDescConsult', minutes: 30, price: 149.5 },
  { id: 'manicure', nameKey: 'svcManicure', descKey: 'svcDescManicure', minutes: 40, price: 179.75 },
]

const STAFF = ['any', 'sara', 'omar', 'laila']
const SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30', '13:00', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30']

function dayKey(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function nextDays(count: number): Date[] {
  const out: Date[] = []
  for (let i = 0; i < count; i++) {
    const d = new Date()
    d.setDate(d.getDate() + i)
    out.push(d)
  }
  return out
}

const DEMO_BOOKINGS: Booking[] = [
  {
    id: 'demo-b1',
    ref: 'BK-7K2P41',
    serviceId: 'haircut',
    staff: 'sara',
    date: dayKey(new Date(Date.now() + 86400000)),
    slot: '10:00',
    name: 'Dana Karim',
    phone: '+20 111 234 5678',
    email: 'dana.karim@example.com',
    createdAt: Date.now() - 7200000,
  },
  {
    id: 'demo-b2',
    ref: 'BK-3M8Q92',
    serviceId: 'facial',
    staff: 'omar',
    date: dayKey(new Date(Date.now() + 86400000)),
    slot: '13:00',
    name: 'Karim Adel',
    phone: '+20 100 987 6543',
    email: 'karim.adel@example.com',
    createdAt: Date.now() - 3600000,
  },
]

const SERVICE_ICONS: Record<string, ReactNode> = {
  haircut: <Scissors size={24} />,
  facial: <Sparkle size={24} />,
  massage: <HandHeart size={24} />,
  consult: <User size={24} />,
  manicure: <Leaf size={24} />,
}

export default function App() {
  const [lang, setLang] = useState<Lang>(() => loadLang('bookly-lang'))
  const t = (key: string) => translate(lang, key)
  const [bookings, setBookings] = useState<Booking[]>(() => loadStored('bookly-bookings', DEMO_BOOKINGS))
  const [view, setView] = useState<'book' | 'mine'>('book')
  const [step, setStep] = useState<Step>(1)
  const [serviceId, setServiceId] = useState<string | null>(null)
  const [staff, setStaff] = useState('any')
  const [date, setDate] = useState<string | null>(null)
  const [slot, setSlot] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [errors, setErrors] = useState<{ name?: string; phone?: string; email?: string }>({})
  const [confirmed, setConfirmed] = useState<Booking | null>(null)
  const [confirmCancel, setConfirmCancel] = useState<string | null>(null)
  const [slotError, setSlotError] = useState('')

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
    saveStored('bookly-lang', lang)
  }, [lang])
  useEffect(() => saveStored('bookly-bookings', bookings), [bookings])

  const days = useMemo(() => nextDays(14), [])
  const service = SERVICES.find((s) => s.id === serviceId) ?? null
  const staffName = (id: string) => (id === 'any' ? t('staffAny') : t(`staff${id[0].toUpperCase()}${id.slice(1)}`))
  const serviceName = (id: string) => t(SERVICES.find((s) => s.id === id)?.nameKey ?? id)

  const takenSlots = useMemo(() => {
    if (!date) return new Set<string>()
    return new Set(bookings.filter((b) => b.date === date && (staff === 'any' || b.staff === staff || b.staff === 'any')).map((b) => b.slot))
  }, [bookings, date, staff])

  function resetFlow() {
    setStep(1)
    setServiceId(null)
    setStaff('any')
    setDate(null)
    setSlot(null)
    setName('')
    setPhone('')
    setEmail('')
    setErrors({})
    setConfirmed(null)
    setSlotError('')
  }

  function submitBooking() {
    const next: typeof errors = {}
    if (name.trim().length < 2) next.name = t('nameError')
    const digits = phone.replace(/\D/g, '')
    if (digits.length < 8) next.phone = t('phoneError')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = t('emailError')
    setErrors(next)
    if (Object.keys(next).length > 0 || !service || !date || !slot) return
    if (bookings.some((b) => b.date === date && b.slot === slot)) {
      setSlotError(t('slotTaken'))
      setStep(2)
      return
    }
    const booking: Booking = {
      id: uid(),
      ref: `BK-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
      serviceId: service.id,
      staff,
      date,
      slot,
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      createdAt: Date.now(),
    }
    setBookings((prev) => [booking, ...prev])
    setConfirmed(booking)
    setStep(4)
  }

  const steps: { n: Step; label: string }[] = [
    { n: 1, label: t('stepService') },
    { n: 2, label: t('stepDate') },
    { n: 3, label: t('stepCustomer') },
    { n: 4, label: t('stepDone') },
  ]

  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold">
        {t('skipToContent')}
      </a>
      <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 pt-8">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#181818] text-white">
            <CalendarBlank size={24} weight="fill" />
          </span>
          <div>
            <p className="title-1 font-semibold">{t('appName')}</p>
            <p className="caption-2 text-neutral-500">{t('appTagline')}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
          className="flex items-center gap-2 rounded-full border border-neutral-300 bg-white px-3 py-2 text-sm font-semibold transition-colors duration-300 hover:bg-neutral-100"
          aria-label={t('language')}
        >
          <Globe size={18} />
          {lang === 'en' ? t('arabic') : t('english')}
        </button>
      </header>

      <main id="main" className="mx-auto max-w-6xl px-4 pb-16 pt-8">
        <nav className="mb-8 flex gap-2" aria-label={t('bookings')}>
          <button type="button" onClick={() => setView('book')} aria-current={view === 'book' ? 'page' : undefined} className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors duration-300 ${view === 'book' ? 'bg-[#181818] text-white' : 'bg-white text-neutral-700 hover:bg-neutral-100'}`}>
            {t('newBooking')}
          </button>
          <button type="button" onClick={() => setView('mine')} aria-current={view === 'mine' ? 'page' : undefined} className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors duration-300 ${view === 'mine' ? 'bg-[#181818] text-white' : 'bg-white text-neutral-700 hover:bg-neutral-100'}`}>
            {t('bookings')} ({bookings.length})
          </button>
        </nav>

        {view === 'mine' && (
          <section aria-label={t('bookings')}>
            <h2 className="heading-5">{t('bookings')}</h2>
            <p className="body-3 mt-2 text-neutral-600">{t('bookingsBody')}</p>
            <p className="caption-4 mt-2 text-neutral-400">{t('demoNote')}</p>
            {bookings.length === 0 ? (
              <div className="mt-6 rounded-3xl border border-neutral-300 bg-white px-6 py-12 text-center">
                <CalendarBlank size={32} className="mx-auto text-neutral-400" />
                <p className="title-1 mt-4 font-semibold">{t('noBookings')}</p>
                <p className="body-3 mt-2 text-neutral-600">{t('noBookingsBody')}</p>
                <button type="button" onClick={() => { setView('book'); resetFlow() }} className="mt-6 rounded-full bg-[#181818] px-6 py-3 text-base font-semibold text-white">{t('newBooking')}</button>
              </div>
            ) : (
              <ul className="mt-6 space-y-3">
                {[...bookings].sort((a, b) => a.date.localeCompare(b.date) || a.slot.localeCompare(b.slot)).map((b) => (
                  <li key={b.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-neutral-200 bg-white px-4 py-4">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#ccfbf1] text-[#115e59]">
                      {SERVICE_ICONS[b.serviceId] ?? <Star size={24} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="title-3 font-semibold">{serviceName(b.serviceId)}</p>
                      <p className="caption-2 text-neutral-500">{b.date} · {b.slot} · {staffName(b.staff)}</p>
                      <p className="caption-2 text-neutral-500">{b.name} · {b.ref}</p>
                    </div>
                    <span className="rounded-full bg-[#d1fae5] px-3 py-1 text-xs font-semibold text-[#065f46]">{t('booked')}</span>
                    {confirmCancel === b.id ? (
                      <span className="flex items-center gap-2">
                        <button type="button" onClick={() => { setBookings((prev) => prev.filter((item) => item.id !== b.id)); setConfirmCancel(null) }} className="rounded-full bg-[#a83232] px-3 py-2 text-xs font-semibold text-white">{t('cancelBooking')}</button>
                        <button type="button" onClick={() => setConfirmCancel(null)} className="rounded-full bg-neutral-100 px-3 py-2 text-xs font-semibold">{t('cancel')}</button>
                      </span>
                    ) : (
                      <button type="button" onClick={() => setConfirmCancel(b.id)} className="rounded-full bg-neutral-100 px-4 py-2 text-xs font-semibold text-[#a83232] transition-colors duration-300 hover:bg-[#fdecec]">
                        {t('cancelBooking')}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {view === 'book' && (
          <section aria-label={t('newBooking')}>
            <ol className="mb-8 flex flex-wrap items-center gap-2" aria-label={t('newBooking')}>
              {steps.map((s, i) => (
                <li key={s.n} className="flex items-center gap-2">
                  <span className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold ${step >= s.n ? 'bg-[#0f766e] text-white' : 'bg-white text-neutral-500'}`}>
                    {step > s.n ? '✓' : s.n}
                  </span>
                  <span className={`text-sm font-medium ${step >= s.n ? 'text-[#181818]' : 'text-neutral-400'}`}>{s.label}</span>
                  {i < steps.length - 1 && <span className="mx-1 h-px w-6 bg-neutral-300" aria-hidden="true" />}
                </li>
              ))}
            </ol>

            {step === 1 && (
              <div>
                <h2 className="heading-5">{t('chooseService')}</h2>
                <p className="caption-4 mt-2 text-neutral-400">{t('demoNote')}</p>
                <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {SERVICES.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => { setServiceId(s.id); setStep(2) }}
                      aria-pressed={serviceId === s.id}
                      className={`rounded-3xl border bg-white p-6 text-start transition-all duration-500 hover:-translate-y-1 ${serviceId === s.id ? 'border-[#0f766e]' : 'border-neutral-200'}`}
                    >
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ccfbf1] text-[#115e59]">{SERVICE_ICONS[s.id]}</span>
                      <span className="title-1 mt-4 block font-semibold">{t(s.nameKey)}</span>
                      <span className="body-3 mt-2 block text-neutral-600">{t(s.descKey)}</span>
                      <span className="caption-2 mt-4 flex items-center gap-4 text-neutral-500">
                        <span className="flex items-center gap-1"><Clock size={14} />{s.minutes} {t('minutes')}</span>
                        <span className="font-semibold text-[#115e59]">E£ {s.price.toFixed(2)}</span>
                      </span>
                    </button>
                  ))}
                </div>
                <div className="mt-6">
                  <label className="title-3 font-medium" htmlFor="staff">{t('staff')}</label>
                  <select id="staff" value={staff} onChange={(e) => setStaff(e.target.value)} className="mt-2 w-full max-w-64 rounded-2xl border border-neutral-300 bg-white px-4 py-3 text-base outline-none focus:border-[#0f766e]">
                    {STAFF.map((id) => (
                      <option key={id} value={id}>{staffName(id)}</option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {step === 2 && service && (
              <div>
                <h2 className="heading-5">{t('chooseDate')}</h2>
                <p className="body-3 mt-2 text-neutral-600">{serviceName(service.id)} · {service.minutes} {t('minutes')} · E£ {service.price.toFixed(2)}</p>
                <div className="mt-6 grid grid-cols-3 gap-2 sm:grid-cols-7">
                  {days.map((d) => {
                    const key = dayKey(d)
                    const selected = date === key
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => { setDate(key); setSlot(null); setSlotError('') }}
                        aria-pressed={selected}
                        className={`rounded-2xl border px-2 py-3 text-center transition-colors duration-300 ${selected ? 'border-[#0f766e] bg-[#0f766e] text-white' : 'border-neutral-200 bg-white hover:border-[#0f766e]'}`}
                      >
                        <span className="block text-xs font-medium opacity-70">{d.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { weekday: 'short' })}</span>
                        <span className="block text-xl font-semibold">{d.getDate()}</span>
                        <span className="block text-xs opacity-70">{d.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { month: 'short' })}</span>
                      </button>
                    )
                  })}
                </div>

                <h3 className="title-1 mt-8 font-semibold">{t('chooseSlot')}</h3>
                {!date ? (
                  <p className="body-3 mt-3 text-neutral-500">{t('pickDateFirst')}</p>
                ) : (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {SLOTS.map((s) => {
                      const taken = takenSlots.has(s)
                      const selected = slot === s
                      return (
                        <button
                          key={s}
                          type="button"
                          disabled={taken}
                          onClick={() => { setSlot(s); setSlotError('') }}
                          aria-pressed={selected}
                          className={`rounded-full px-4 py-2 text-sm font-semibold tabular-nums transition-colors duration-300 ${
                            taken ? 'cursor-not-allowed bg-neutral-100 text-neutral-300 line-through' : selected ? 'bg-[#0f766e] text-white' : 'bg-white text-neutral-700 hover:bg-[#ccfbf1]'
                          }`}
                        >
                          {s}
                        </button>
                      )
                    })}
                  </div>
                )}
                {slotError && <p className="mt-3 text-sm font-medium text-[#a83232]" role="alert">{slotError}</p>}
                <div className="mt-8 flex flex-wrap gap-2">
                  <button type="button" onClick={() => setStep(1)} className="rounded-full bg-neutral-100 px-6 py-3 text-base font-semibold">{t('backToBooking')}</button>
                  <button type="button" disabled={!date || !slot} onClick={() => setStep(3)} className="rounded-full bg-[#181818] px-6 py-3 text-base font-semibold text-white transition-colors duration-300 hover:bg-[#313131] disabled:cursor-not-allowed disabled:opacity-40">
                    {t('next')}
                  </button>
                </div>
              </div>
            )}

            {step === 3 && service && (
              <div className="max-w-2xl">
                <h2 className="heading-5">{t('yourDetails')}</h2>
                <div className="mt-6 rounded-3xl border border-neutral-200 bg-white px-6 py-6">
                  <p className="title-3 font-semibold">{t('summary')}</p>
                  <p className="body-3 mt-2 text-neutral-600">{serviceName(service.id)} · {date} · {slot} · {staffName(staff)}</p>
                  <p className="body-3 text-neutral-600">E£ {service.price.toFixed(2)} · {service.minutes} {t('minutes')}</p>
                </div>
                <div className="mt-6 space-y-4">
                  <div>
                    <label className="title-3 font-medium" htmlFor="cust-name">{t('customerName')}</label>
                    <input id="cust-name" value={name} onChange={(e) => setName(e.target.value)} className="mt-2 w-full rounded-2xl border border-neutral-300 bg-white px-4 py-3 text-base outline-none focus:border-[#0f766e]" />
                    {errors.name && <p className="mt-1 text-sm font-medium text-[#a83232]" role="alert">{errors.name}</p>}
                  </div>
                  <div>
                    <label className="title-3 font-medium" htmlFor="cust-phone">{t('customerPhone')}</label>
                    <input id="cust-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-2 w-full rounded-2xl border border-neutral-300 bg-white px-4 py-3 text-base outline-none focus:border-[#0f766e]" />
                    {errors.phone && <p className="mt-1 text-sm font-medium text-[#a83232]" role="alert">{errors.phone}</p>}
                  </div>
                  <div>
                    <label className="title-3 font-medium" htmlFor="cust-email">{t('customerEmail')}</label>
                    <input id="cust-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-2 w-full rounded-2xl border border-neutral-300 bg-white px-4 py-3 text-base outline-none focus:border-[#0f766e]" />
                    {errors.email && <p className="mt-1 text-sm font-medium text-[#a83232]" role="alert">{errors.email}</p>}
                  </div>
                </div>
                <div className="mt-8 flex flex-wrap gap-2">
                  <button type="button" onClick={() => setStep(2)} className="rounded-full bg-neutral-100 px-6 py-3 text-base font-semibold">{t('backToBooking')}</button>
                  <button type="button" onClick={submitBooking} className="rounded-full bg-[#0f766e] px-6 py-3 text-base font-semibold text-white transition-colors duration-300 hover:bg-[#115e59]">
                    {t('confirmBooking')}
                  </button>
                </div>
              </div>
            )}

            {step === 4 && confirmed && (
              <div className="mx-auto max-w-2xl rounded-3xl border border-neutral-200 bg-white px-6 py-12 text-center">
                <CheckCircle size={48} weight="fill" className="mx-auto text-[#0f766e]" />
                <h2 className="heading-3 mt-4">{t('bookingConfirmed')}</h2>
                <p className="body-3 mt-2 text-neutral-600">{t('thankYou')}</p>
                <div className="mx-auto mt-8 max-w-md rounded-2xl bg-[#f6fafa] px-6 py-6 text-start">
                  <p className="flex justify-between text-sm"><span className="text-neutral-500">{t('bookingRef')}</span><span className="font-semibold">{confirmed.ref}</span></p>
                  <p className="mt-2 flex justify-between text-sm"><span className="text-neutral-500">{t('service')}</span><span className="font-semibold">{serviceName(confirmed.serviceId)}</span></p>
                  <p className="mt-2 flex justify-between text-sm"><span className="text-neutral-500">{t('date')}</span><span className="font-semibold">{confirmed.date} · {confirmed.slot}</span></p>
                  <p className="mt-2 flex justify-between text-sm"><span className="text-neutral-500">{t('staff')}</span><span className="font-semibold">{staffName(confirmed.staff)}</span></p>
                  <p className="mt-2 flex justify-between text-sm"><span className="text-neutral-500">{t('customerName')}</span><span className="font-semibold">{confirmed.name}</span></p>
                </div>
                <div className="mt-8 flex flex-wrap justify-center gap-2">
                  <button type="button" onClick={resetFlow} className="rounded-full bg-[#181818] px-6 py-3 text-base font-semibold text-white">{t('newBooking')}</button>
                  <button type="button" onClick={() => { setView('mine'); resetFlow() }} className="rounded-full bg-neutral-100 px-6 py-3 text-base font-semibold">{t('bookings')}</button>
                </div>
              </div>
            )}
          </section>
        )}
      </main>

      <footer className="border-t border-neutral-200 py-8 text-center">
        <p className="caption-2 text-neutral-500">{t('footerNote')}</p>
      </footer>
    </div>
  )
}
