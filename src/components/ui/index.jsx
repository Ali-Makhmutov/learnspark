export function ProgressBar({ value, className = '' }) {
  return (
    <div className={`h-2 overflow-hidden rounded-full bg-slate-200 ${className}`}>
      <div className="h-full rounded-full bg-cyan-600 transition-all duration-500" style={{ width: `${value}%` }} />
    </div>
  )
}

export function StatusPill({ tone = 'slate', children }) {
  const tones = {
    slate: 'bg-slate-100 text-slate-700',
    cyan: 'bg-cyan-50 text-cyan-800',
    emerald: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-800',
    rose: 'bg-rose-50 text-rose-700',
  }

  return <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${tones[tone] || tones.slate}`}>{children}</span>
}

export function StatCard({ label, value, sub }) {
  return (
    <div className="panel p-5">
      <p className="text-xs uppercase tracking-[0.24em] text-slate-400">{label}</p>
      <p className="mt-4 font-display text-4xl text-slate-950">{value}</p>
      {sub && <p className="mt-2 text-sm text-slate-500">{sub}</p>}
    </div>
  )
}

export function LessonCard({ lesson, onOpen }) {
  const tone =
    lesson.state === 'complete'
      ? 'emerald'
      : lesson.state === 'in_progress'
      ? 'cyan'
      : lesson.state === 'ready'
      ? 'slate'
      : 'rose'

  const label =
    lesson.state === 'complete'
      ? 'Завершен'
      : lesson.state === 'in_progress'
      ? 'В процессе'
      : lesson.state === 'ready'
      ? 'Готов к старту'
      : 'Закрыт'

  return (
    <button
      onClick={onOpen}
      disabled={!lesson.unlocked}
      className="panel p-5 text-left transition hover:-translate-y-0.5 disabled:opacity-60 disabled:hover:translate-y-0"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Lesson {lesson.position}</p>
          <h3 className="mt-2 text-lg font-semibold text-slate-950">{lesson.title}</h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">{lesson.summary}</p>
        </div>
        <StatusPill tone={tone}>{label}</StatusPill>
      </div>

      <div className="mt-5 grid gap-2 text-sm text-slate-600">
        <p>Видео: {lesson.progress.videoCompleted ? 'да' : 'нет'}</p>
        <p>Тест: {lesson.progress.quizCompleted ? `${lesson.progress.quizScore}/${lesson.progress.quizTotal}` : 'не пройден'}</p>
        {lesson.hasCodingCheckpoint && <p>Кодинг: {lesson.progress.codingPassed ? 'зачтено' : 'ожидает'}</p>}
      </div>
    </button>
  )
}
