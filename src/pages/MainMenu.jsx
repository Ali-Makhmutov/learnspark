import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { ProgressBar, StatusPill } from '../components/ui'

const defaultFilters = {
  trackFilter: 'all',
  statusFilter: 'all',
  sortBy: 'position',
}

export default function MainMenu() {
  const { course, roadmap, nextLesson, refreshCourse, loading, stats } = useApp()
  const navigate = useNavigate()
  const [draftFilters, setDraftFilters] = useState(defaultFilters)
  const [appliedFilters, setAppliedFilters] = useState(defaultFilters)
  const [selectedLessonId, setSelectedLessonId] = useState('')

  useEffect(() => {
    refreshCourse()
  }, [])

  const tracks = course?.tracks || []
  const unlockedLessons = useMemo(() => roadmap.filter((lesson) => lesson.unlocked), [roadmap])
  const continueLessonId = nextLesson?.id || unlockedLessons[0]?.id || null

  useEffect(() => {
    if (!selectedLessonId && unlockedLessons[0]) {
      setSelectedLessonId(String(unlockedLessons[0].id))
    }
  }, [selectedLessonId, unlockedLessons])

  const filteredLessons = useMemo(() => {
    let items = [...roadmap]

    if (appliedFilters.trackFilter !== 'all') {
      items = items.filter((lesson) => lesson.trackId === appliedFilters.trackFilter)
    }

    if (appliedFilters.statusFilter === 'active') {
      items = items.filter((lesson) => lesson.unlocked && !lesson.completed)
    }

    if (appliedFilters.statusFilter === 'completed') {
      items = items.filter((lesson) => lesson.completed)
    }

    if (appliedFilters.statusFilter === 'locked') {
      items = items.filter((lesson) => !lesson.unlocked)
    }

    if (appliedFilters.sortBy === 'position') {
      items.sort((a, b) => {
        if (a.trackTitle === b.trackTitle) return a.position - b.position
        return a.trackTitle.localeCompare(b.trackTitle)
      })
    }

    if (appliedFilters.sortBy === 'title') {
      items.sort((a, b) => a.title.localeCompare(b.title))
    }

    if (appliedFilters.sortBy === 'status') {
      const order = { in_progress: 0, ready: 1, complete: 2, locked: 3 }
      items.sort((a, b) => (order[a.state] ?? 9) - (order[b.state] ?? 9))
    }

    return items
  }, [roadmap, appliedFilters])

  function applyFilters() {
    setAppliedFilters(draftFilters)
  }

  function resetFilters() {
    setDraftFilters(defaultFilters)
    setAppliedFilters(defaultFilters)
  }

  function openSelectedLesson() {
    if (!selectedLessonId) return
    navigate(`/lesson/${selectedLessonId}`)
  }

  if (!course) {
    return <div className="page-shell text-sm text-slate-500">{loading ? 'Загружаю главное меню...' : 'Данные недоступны.'}</div>
  }

  return (
    <div className="page-shell space-y-8">
      <section className="hero-grid">
        <div className="hero-card text-white">
          <div className="inline-flex rounded-full border border-white/10 bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.28em] text-cyan-200">
            Главное меню
          </div>
          <h1 className="mt-5 font-display text-4xl leading-tight md:text-5xl">Все курсы, уроки и быстрый доступ к обучению в LearnShark.</h1>
          <p className="mt-5 max-w-3xl text-sm leading-7 text-slate-300 md:text-base">
            Здесь можно сразу открыть нужный урок, отфильтровать список по статусу и курсу, а затем продолжить обучение с того места, где пользователь остановился.
          </p>

          <div className="mt-8 grid gap-4 md:grid-cols-[1fr_auto]">
            <label className="rounded-[24px] bg-white/10 p-4">
              <span className="block text-xs uppercase tracking-[0.24em] text-cyan-100">Быстрый переход к уроку</span>
              <select
                value={selectedLessonId}
                onChange={(event) => {
                  const value = event.target.value
                  setSelectedLessonId(value)
                  if (value) navigate(`/lesson/${value}`)
                }}
                className="mt-3 w-full bg-transparent text-sm text-white outline-none"
              >
                <option value="" className="text-slate-900">
                  Выбери урок
                </option>
                {unlockedLessons.map((lesson) => (
                  <option key={lesson.id} value={lesson.id} className="text-slate-900">
                    {lesson.trackTitle} · Урок {lesson.position} · {lesson.title}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex flex-col gap-3 md:justify-end">
              <button onClick={() => continueLessonId && navigate(`/lesson/${continueLessonId}`)} disabled={!continueLessonId} className="btn-primary">
                Продолжить обучение
              </button>
              <button onClick={openSelectedLesson} className="btn-outline border-white/20 bg-white/10 text-white hover:bg-white/15">
                Открыть выбранный урок
              </button>
            </div>
          </div>
        </div>

        <div className="panel p-6 md:p-7">
          <p className="eyebrow">Сводка</p>
          <h2 className="section-title mt-2">Рабочая картина по платформе</h2>
          <div className="mt-6 grid gap-4">
            <SummaryCard label="Курсов в системе" value={`${tracks.length}`} hint="Все направления доступны из одного аккаунта." />
            <SummaryCard label="Уроков в каталоге" value={`${roadmap.length}`} hint="Уроки, тесты и кодинг связаны с реальным прогрессом." />
            <div className="rounded-[24px] bg-slate-50 p-5">
              <div className="flex items-center justify-between text-sm text-slate-500">
                <span>Общий прогресс</span>
                <span>{stats?.progressPercent ?? 0}%</span>
              </div>
              <ProgressBar value={stats?.progressPercent ?? 0} className="mt-3" />
              <p className="mt-3 text-sm leading-6 text-slate-500">
                Следующий рекомендуемый урок: {nextLesson ? `${nextLesson.trackTitle} — ${nextLesson.title}` : 'можно выбрать любой доступный урок'}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="panel p-6 md:p-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Фильтр уроков</p>
            <h2 className="section-title mt-2">Найди нужный урок быстро</h2>
            <p className="section-copy mt-3 max-w-3xl">
              Выбери курс, статус и сортировку, а затем нажми кнопку применения фильтра. Это даст предсказуемый результат и не будет неожиданно перестраивать список при каждом клике.
            </p>
          </div>
          <StatusPill tone="slate">{filteredLessons.length} уроков в выдаче</StatusPill>
        </div>

        <div className="mt-6 grid gap-4 xl:grid-cols-[1fr_1fr_1fr_auto_auto]">
          <FilterSelect
            label="Курс"
            value={draftFilters.trackFilter}
            onChange={(value) => setDraftFilters((current) => ({ ...current, trackFilter: value }))}
            options={[
              { value: 'all', label: 'Все курсы' },
              ...tracks.map((track) => ({ value: track.id, label: track.title })),
            ]}
          />

          <FilterSelect
            label="Статус"
            value={draftFilters.statusFilter}
            onChange={(value) => setDraftFilters((current) => ({ ...current, statusFilter: value }))}
            options={[
              { value: 'all', label: 'Все уроки' },
              { value: 'active', label: 'Изучаю сейчас' },
              { value: 'completed', label: 'Завершенные' },
              { value: 'locked', label: 'Заблокированные' },
            ]}
          />

          <FilterSelect
            label="Сортировка"
            value={draftFilters.sortBy}
            onChange={(value) => setDraftFilters((current) => ({ ...current, sortBy: value }))}
            options={[
              { value: 'position', label: 'По порядку' },
              { value: 'title', label: 'По названию' },
              { value: 'status', label: 'По статусу' },
            ]}
          />

          <button onClick={applyFilters} className="btn-primary xl:self-end">
            Применить фильтр
          </button>
          <button onClick={resetFilters} className="btn-outline xl:self-end">
            Сбросить
          </button>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {(stats?.trackStats || []).map((track) => (
          <button
            key={track.id}
            onClick={() => navigate(track.nextLesson ? `/lesson/${track.nextLesson.id}` : '/my-lessons')}
            className="panel p-5 text-left transition hover:border-cyan-300"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-950">{track.title}</p>
                <p className="mt-2 text-sm text-slate-500">
                  {track.completedLessons} из {track.totalLessons} завершено
                </p>
              </div>
              <StatusPill tone={track.progressPercent > 0 ? 'cyan' : 'slate'}>{track.progressPercent}%</StatusPill>
            </div>
            <ProgressBar value={track.progressPercent} className="mt-4" />
            <p className="mt-3 text-xs text-slate-500">
              {track.nextLesson ? `Открыть следующий урок: ${track.nextLesson.title}` : 'Курс завершен'}
            </p>
          </button>
        ))}
      </section>

      <section className="panel p-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Каталог уроков</p>
            <h2 className="section-title mt-2">Выбирай и переходи сразу в урок</h2>
          </div>
          <StatusPill tone="slate">{filteredLessons.length} записей</StatusPill>
        </div>

        <div className="mt-6 grid gap-4">
          {filteredLessons.map((lesson) => (
            <button
              key={lesson.id}
              onClick={() => lesson.unlocked && navigate(`/lesson/${lesson.id}`)}
              disabled={!lesson.unlocked}
              className="rounded-[24px] border border-slate-200 bg-slate-50 p-5 text-left transition hover:border-cyan-300 hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-[0.24em] text-slate-400">
                    <span>{lesson.trackTitle}</span>
                    <span>Урок {lesson.position}</span>
                  </div>
                  <h3 className="mt-2 text-lg font-semibold text-slate-950">{lesson.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{lesson.summary}</p>
                </div>
                <StatusPill
                  tone={lesson.completed ? 'emerald' : lesson.state === 'in_progress' ? 'cyan' : lesson.unlocked ? 'slate' : 'rose'}
                >
                  {lesson.completed ? 'Завершен' : lesson.state === 'in_progress' ? 'В процессе' : lesson.unlocked ? 'Доступен' : 'Закрыт'}
                </StatusPill>
              </div>

              <div className="mt-5 grid gap-3 md:grid-cols-[1fr_1fr_1fr_auto] md:items-center">
                <div className="grid gap-2 text-sm text-slate-600">
                  <p>Видео: {lesson.progress.videoCompleted ? 'просмотрено' : 'не просмотрено'}</p>
                  <p>Тест: {lesson.progress.quizCompleted ? `${lesson.progress.quizScore}/${lesson.progress.quizTotal}` : 'не пройден'}</p>
                  <p>Кодинг: {lesson.hasCodingCheckpoint ? (lesson.progress.codingPassed ? 'зачтен' : 'ожидает') : 'не требуется'}</p>
                </div>
                <div className="md:col-span-2">
                  <ProgressBar value={lesson.completed ? 100 : lesson.state === 'in_progress' ? 55 : lesson.unlocked ? 15 : 0} />
                </div>
                <div className="justify-self-start md:justify-self-end">
                  <span className="inline-flex items-center rounded-2xl bg-slate-950 px-4 py-2 text-sm font-semibold text-white">
                    {lesson.unlocked ? 'Открыть урок' : 'Ожидает открытия'}
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}

function SummaryCard({ label, value, hint }) {
  return (
    <div className="rounded-[24px] border border-slate-200 bg-white p-5">
      <p className="text-xs uppercase tracking-[0.24em] text-slate-400">{label}</p>
      <p className="mt-3 text-3xl font-semibold text-slate-950">{value}</p>
      <p className="mt-2 text-sm leading-6 text-slate-500">{hint}</p>
    </div>
  )
}

function FilterSelect({ label, value, onChange, options }) {
  return (
    <label className="rounded-[24px] border border-slate-200 bg-white p-4">
      <span className="block text-xs uppercase tracking-[0.24em] text-slate-400">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className="mt-3 w-full bg-transparent text-sm text-slate-900 outline-none">
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}
