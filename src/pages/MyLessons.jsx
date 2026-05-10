import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { ProgressBar, StatusPill } from '../components/ui'

export default function MyLessons() {
  const { roadmap, stats, nextLesson, refreshCourse, loading } = useApp()
  const navigate = useNavigate()

  useEffect(() => {
    refreshCourse()
  }, [])

  const activeLessons = roadmap.filter((lesson) => lesson.unlocked && !lesson.completed)
  const completedLessons = roadmap.filter((lesson) => lesson.completed)
  const activeTracks = (stats?.trackStats || []).filter((track) => track.progressPercent > 0)

  if (!stats) {
    return <div className="page-shell text-sm text-slate-500">{loading ? 'Загружаю мои уроки...' : 'Данные недоступны.'}</div>
  }

  return (
    <div className="page-shell space-y-8">
      <section className="panel p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="eyebrow">Мои уроки</p>
            <h1 className="section-title mt-2">Уроки, которые пользователь изучает</h1>
            <p className="section-copy mt-3 max-w-3xl">
              Здесь собраны только уроки текущего пользователя: в процессе, доступные к началу и уже завершенные — сразу по всем активным курсам.
            </p>
          </div>
          {nextLesson && (
            <button onClick={() => navigate(`/lesson/${nextLesson.id}`)} className="btn-primary">
              Вернуться к следующему уроку
            </button>
          )}
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-4">
          <div className="rounded-[24px] bg-slate-50 p-5">
            <p className="text-xs uppercase tracking-[0.24em] text-slate-400">В процессе</p>
            <p className="mt-3 font-display text-4xl text-slate-950">{activeLessons.length}</p>
          </div>
          <div className="rounded-[24px] bg-slate-50 p-5">
            <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Завершено</p>
            <p className="mt-3 font-display text-4xl text-slate-950">{completedLessons.length}</p>
          </div>
          <div className="rounded-[24px] bg-slate-50 p-5">
            <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Активных курсов</p>
            <p className="mt-3 font-display text-4xl text-slate-950">{activeTracks.length}</p>
          </div>
          <div className="rounded-[24px] bg-slate-50 p-5">
            <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Общий прогресс</p>
            <p className="mt-3 font-display text-4xl text-slate-950">{stats.progressPercent}%</p>
            <ProgressBar value={stats.progressPercent} className="mt-3" />
          </div>
        </div>
      </section>

      <section className="panel p-6">
        <p className="eyebrow">Курсы</p>
        <h2 className="section-title mt-2">Мой прогресс по направлениям</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {stats.trackStats.map((track) => (
            <div key={track.id} className="rounded-[24px] border border-slate-200 bg-slate-50 p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-950">{track.title}</p>
                  <p className="mt-2 text-xs text-slate-500">
                    {track.completedLessons} из {track.totalLessons} уроков
                  </p>
                </div>
                <StatusPill tone={track.progressPercent > 0 ? 'cyan' : 'slate'}>{track.progressPercent}%</StatusPill>
              </div>
              <ProgressBar value={track.progressPercent} className="mt-4" />
              <p className="mt-3 text-xs text-slate-500">{track.nextLesson ? `Следующий: ${track.nextLesson.title}` : 'Курс завершен'}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <div className="panel p-6">
          <p className="eyebrow">Активные уроки</p>
          <h2 className="section-title mt-2">Сейчас изучаю</h2>
          <div className="mt-6 grid gap-4">
            {activeLessons.map((lesson) => (
              <div key={lesson.id} className="rounded-[24px] border border-slate-200 bg-slate-50 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-[0.24em] text-slate-400">
                      {lesson.trackTitle} • Урок {lesson.position}
                    </p>
                    <h3 className="mt-2 text-lg font-semibold text-slate-950">{lesson.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-slate-600">{lesson.summary}</p>
                  </div>
                  <StatusPill tone={lesson.state === 'in_progress' ? 'cyan' : 'slate'}>
                    {lesson.state === 'in_progress' ? 'В процессе' : 'Готов'}
                  </StatusPill>
                </div>
                <div className="mt-5 flex flex-wrap gap-3">
                  <button onClick={() => navigate(`/lesson/${lesson.id}`)} className="btn-primary">
                    Открыть урок
                  </button>
                  <button onClick={() => navigate(`/quiz/${lesson.id}`)} className="btn-outline">
                    Открыть тест
                  </button>
                </div>
              </div>
            ))}
            {activeLessons.length === 0 && <div className="rounded-[24px] bg-slate-50 p-5 text-sm text-slate-500">Активных уроков пока нет.</div>}
          </div>
        </div>

        <div className="panel p-6">
          <p className="eyebrow">История</p>
          <h2 className="section-title mt-2">Завершенные уроки</h2>
          <div className="mt-6 grid gap-3">
            {completedLessons.map((lesson) => (
              <button
                key={lesson.id}
                onClick={() => navigate(`/lesson/${lesson.id}`)}
                className="flex items-center gap-4 rounded-[22px] border border-slate-200 bg-white px-4 py-4 text-left transition hover:border-emerald-300"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-sm font-semibold text-emerald-700">
                  {lesson.position}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-950">{lesson.title}</p>
                  <p className="mt-1 text-xs text-slate-500">{lesson.trackTitle}</p>
                </div>
                <StatusPill tone="emerald">Готово</StatusPill>
              </button>
            ))}
            {completedLessons.length === 0 && <div className="rounded-[24px] bg-slate-50 p-5 text-sm text-slate-500">Завершенных уроков пока нет.</div>}
          </div>
        </div>
      </section>
    </div>
  )
}
