import { useState } from 'react'

const initialForm = {
  name: '',
  email: '',
  password: '',
}

const highlights = [
  { title: '5 направлений', text: 'Python, JavaScript, SQL, Data Science и C++ в одной платформе.' },
  { title: 'Реальный прогресс', text: 'Учитываются только просмотренные уроки, тесты и практические результаты.' },
  { title: 'AI-помощник', text: 'Ассистент подскажет по уроку, коду, тесту и ошибке в любой момент.' },
]

export default function Auth({ onSubmit, loading, error }) {
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState(initialForm)

  function updateField(key, value) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    await onSubmit(mode, form)
  }

  return (
    <div className="min-h-screen bg-auth">
      <div className="mx-auto grid min-h-screen max-w-[1440px] lg:grid-cols-[1.1fr_0.9fr]">
        <section className="flex flex-col justify-between px-6 py-8 md:px-10 md:py-10 xl:px-14">
          <div>
            <div className="inline-flex items-center gap-3 rounded-full border border-white/15 bg-white/8 px-4 py-2 text-sm text-cyan-100">
              <span className="h-2 w-2 rounded-full bg-cyan-300" />
              LearnShark
            </div>

            <div className="mt-10 max-w-4xl">
              <h1 className="font-display text-4xl leading-tight text-white md:text-6xl">
                Учись на одной платформе сразу по разным языкам программирования.
              </h1>
              <p className="mt-6 max-w-2xl text-base leading-8 text-slate-300 md:text-lg">
                LearnShark помогает проходить уроки, смотреть видео, решать тесты, писать код и видеть только настоящий
                прогресс без фейковых процентов.
              </p>
            </div>

            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {highlights.map((item) => (
                <Feature key={item.title} title={item.title} text={item.text} />
              ))}
            </div>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-3">
            <Metric value="50+" label="уроков уже в системе" />
            <Metric value="5" label="вопросов после каждого урока" />
            <Metric value="24/7" label="доступ к AI-ассистенту" />
          </div>
        </section>

        <section className="flex items-center justify-center px-6 py-8 md:px-10 md:py-10 xl:px-14">
          <div className="w-full max-w-[480px] rounded-[32px] border border-white/70 bg-white/96 p-8 shadow-[0_28px_90px_rgba(15,23,42,0.22)] md:p-10">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.28em] text-cyan-700">LearnShark</p>
                <h2 className="mt-3 text-3xl font-semibold text-slate-950">{mode === 'login' ? 'Вход в кабинет' : 'Создать аккаунт'}</h2>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  {mode === 'login'
                    ? 'Продолжай обучение, возвращайся к своим урокам и открывай следующий шаг.'
                    : 'Создай аккаунт и начни обучение по выбранным направлениям с реальным прогрессом.'}
                </p>
              </div>
            </div>

            <div className="mt-8 flex rounded-2xl bg-slate-100 p-1.5">
              <button onClick={() => setMode('login')} className={`auth-tab ${mode === 'login' ? 'auth-tab-active' : ''}`}>
                Вход
              </button>
              <button onClick={() => setMode('register')} className={`auth-tab ${mode === 'register' ? 'auth-tab-active' : ''}`}>
                Регистрация
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              {mode === 'register' && (
                <Field label="Имя" value={form.name} onChange={(value) => updateField('name', value)} placeholder="Алия" />
              )}
              <Field
                label="Почта"
                type="email"
                value={form.email}
                onChange={(value) => updateField('email', value)}
                placeholder="you@example.com"
              />
              <Field
                label="Пароль"
                type="password"
                value={form.password}
                onChange={(value) => updateField('password', value)}
                placeholder="Минимум 6 символов"
              />

              {error && <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}

              <button disabled={loading} className="w-full btn-primary !rounded-2xl !py-3.5">
                {loading ? 'Секунду...' : mode === 'login' ? 'Войти в LearnShark' : 'Создать аккаунт'}
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  )
}

function Feature({ title, text }) {
  return (
    <div className="rounded-[26px] border border-white/12 bg-white/6 p-5 backdrop-blur-sm">
      <p className="text-xl font-semibold text-white">{title}</p>
      <p className="mt-3 text-sm leading-6 text-slate-300">{text}</p>
    </div>
  )
}

function Metric({ value, label }) {
  return (
    <div className="rounded-[24px] border border-white/10 bg-slate-950/30 px-5 py-5">
      <p className="text-3xl font-semibold text-white">{value}</p>
      <p className="mt-2 text-sm text-slate-300">{label}</p>
    </div>
  )
}

function Field({ label, onChange, ...props }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-slate-700">{label}</span>
      <input
        {...props}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-slate-900 outline-none transition focus:border-cyan-500 focus:bg-white"
      />
    </label>
  )
}
