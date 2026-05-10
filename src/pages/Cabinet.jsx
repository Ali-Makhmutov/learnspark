import { useEffect } from 'react'
import { useApp } from '../context/AppContext'
import { ProgressBar, StatCard, StatusPill } from '../components/ui'

export default function Cabinet() {
  const { user, course, stats, nextLesson, refreshCourse, loading } = useApp()

  useEffect(() => {
    refreshCourse()
  }, [])

  if (!user || !course || !stats) {
    return <div className="page-shell text-sm text-slate-500">{loading ? 'Загружаю кабинет...' : 'Кабинет недоступен.'}</div>
  }

  return (
    <div className="page-shell space-y-8">
      <section className="panel p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="flex items-start gap-5">
            <div className="flex h-20 w-20 items-center justify-center rounded-[28px] bg-slate-950 text-xl font-semibold text-white">
              {user.name?.slice(0, 2).toUpperCase() || 'US'}
            </div>
            <div>
              <p className="eyebrow">Кабинет</p>
              <h1 className="section-title mt-2">{user.name}</h1>
              <p className="section-copy mt-2">{user.email}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <StatusPill tone="cyan">{course.title}</StatusPill>
                <StatusPill tone="slate">Курсов: {course.tracks.length}</StatusPill>
                <StatusPill tone="slate">Следующий урок: {nextLesson?.trackTitle ? `${nextLesson.trackTitle} - ${nextLesson.position}` : 'не выбран'}</StatusPill>
              </div>
            </div>
          </div>

          <div className="min-w-[280px] rounded-[24px] bg-slate-50 p-5">
            <div className="flex items-center justify-between text-sm text-slate-500">
              <span>Реальный прогресс</span>
              <span>{stats.progressPercent}%</span>
            </div>
            <ProgressBar value={stats.progressPercent} className="mt-3" />
            <p className="mt-3 text-sm text-slate-500">Прогресс обновляется только после завершенных действий пользователя по всем курсам.</p>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Пройдено уроков" value={stats.completedLessons} sub={`Из ${stats.totalLessons}`} />
        <StatCard label="Пройдено тестов" value={stats.quizAttempts} sub="Сохраняются в базе пользователя" />
        <StatCard label="Кодинг зачтен" value={stats.codingPassed} sub="Письменные задания после крупных блоков" />
        <StatCard label="Средний балл" value={`${stats.averageQuizScore}%`} sub="По завершенным тестам" />
      </section>

      <section className="panel p-6">
        <p className="eyebrow">Курсы</p>
        <h2 className="section-title mt-2">Прогресс по направлениям</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {stats.trackStats.map((track) => (
            <div key={track.id} className="rounded-[24px] border border-slate-200 bg-slate-50 p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-950">{track.title}</p>
                  <p className="mt-2 text-xs text-slate-500">
                    {track.completedLessons} из {track.totalLessons}
                  </p>
                </div>
                <StatusPill tone={track.progressPercent > 0 ? 'cyan' : 'slate'}>{track.progressPercent}%</StatusPill>
              </div>
              <ProgressBar value={track.progressPercent} className="mt-4" />
              <p className="mt-3 text-xs text-slate-500">
                {track.nextLesson ? `Следующий: ${track.nextLesson.title}` : 'Курс завершен'}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-[1fr_1fr]">
        <div className="panel p-6">
          <p className="eyebrow">Личная информация</p>
          <h2 className="section-title mt-2">Профиль пользователя</h2>
          <div className="mt-6 grid gap-4">
            <InfoRow label="Имя" value={user.name} />
            <InfoRow label="Почта" value={user.email} />
            <InfoRow label="Платформа" value={course.title} />
            <InfoRow label="Следующий урок" value={nextLesson?.title || 'Не выбран'} />
          </div>
        </div>

        <div className="panel p-6">
          <p className="eyebrow">Обучение</p>
          <h2 className="section-title mt-2">Текущая учебная сводка</h2>
          <div className="mt-6 grid gap-4">
            <InfoRow label="Просмотрено видео" value={`${stats.videoCompleted}`} />
            <InfoRow label="Минут обучения" value={`${stats.minutesLearned}`} />
            <InfoRow label="Общий прогресс" value={`${stats.progressPercent}%`} />
            <InfoRow label="Средний результат тестов" value={`${stats.averageQuizScore}%`} />
          </div>
        </div>
      </section>
    </div>
  )
}

function InfoRow({ label, value }) {
  return (
    <div className="flex items-center justify-between rounded-[20px] border border-slate-200 bg-slate-50 px-4 py-4">
      <span className="text-sm text-slate-500">{label}</span>
      <span className="text-sm font-semibold text-slate-950">{value}</span>
    </div>
  )
}
