import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useApp } from '../context/AppContext'

export default function Lesson() {
  const { lessonId } = useParams()
  const navigate = useNavigate()
  const { lesson, lessonNavigation, refreshLesson, refreshCourse, completeVideo, loading, error } = useApp()
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    refreshLesson(lessonId)
  }, [lessonId])

  async function handleVideoComplete() {
    setBusy(true)
    try {
      await completeVideo(lessonId)
      await refreshLesson(lessonId)
      await refreshCourse()
    } finally {
      setBusy(false)
    }
  }

  if (loading && !lesson) {
    return <div className="page-shell text-sm text-slate-500">Загружаю урок...</div>
  }

  if (!lesson) {
    return <div className="page-shell text-sm text-rose-600">{error || 'Урок не найден.'}</div>
  }

  const progress = lesson.progress || {}
  const goals = Array.isArray(lesson.goals) ? lesson.goals : []
  const keyPoints = Array.isArray(lesson.keyPoints) ? lesson.keyPoints : []
  const practiceSteps = Array.isArray(lesson.practiceSteps) ? lesson.practiceSteps : []
  const homework = lesson.homework || 'Домашнее задание пока не добавлено.'
  const result = lesson.result || 'Результат урока пока не описан.'
  const extraPractice = lesson.extraPractice || 'Дополнительная практика появится здесь.'
  const article = lesson.article || 'Материал урока временно недоступен.'
  const codePractice = lesson.codePractice || null
  const previousLessonId = lessonNavigation?.previousLessonId
  const nextLessonId = lessonNavigation?.nextLessonId

  return (
    <div className="page-shell space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow">{lesson.trackTitle} · Lesson {lesson.position}</p>
          <h1 className="section-title mt-2">{lesson.title}</h1>
          <p className="section-copy mt-3 max-w-3xl">{lesson.summary}</p>
        </div>
        <div className="lesson-status-card">
          <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Статус</p>
          <p className="text-sm text-slate-700 mt-2">Видео: {progress.videoCompleted ? 'завершено' : 'не отмечено'}</p>
          <p className="text-sm text-slate-700 mt-1">
            Тест: {progress.quizCompleted ? `${progress.quizScore}/${progress.quizTotal}` : 'не пройден'}
          </p>
          {lesson.hasCodingCheckpoint && (
            <p className="text-sm text-slate-700 mt-1">Кодинг: {progress.codingPassed ? 'зачтено' : 'ожидает решения'}</p>
          )}
        </div>
      </div>

      <div className="grid gap-8 xl:grid-cols-[1.2fr_0.8fr]">
        <section className="space-y-6">
          <div className="panel p-5 md:p-7">
            {lesson.embedUrl ? (
              <div className="aspect-video overflow-hidden rounded-3xl bg-slate-950">
                <iframe
                  src={lesson.embedUrl}
                  title={lesson.videoTitle}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : (
              <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 px-6 py-10 text-sm text-slate-500">
                Видео временно недоступно. Можно перейти к материалу урока и тесту.
              </div>
            )}

            <div className="flex flex-wrap gap-3 mt-5">
              <button onClick={handleVideoComplete} disabled={busy} className="btn-primary">
                {busy ? 'Сохраняю...' : 'Отметить видео как просмотренное'}
              </button>
              <Link to={`/quiz/${lesson.id}`} className="btn-outline">
                Пройти тест на 5 вопросов
              </Link>
              {lesson.hasCodingCheckpoint && (
                <Link to={`/coding/${lesson.id}`} className="btn-outline">
                  Открыть письменный кодинг-тест
                </Link>
              )}
            </div>
          </div>

          <div className="panel p-6">
            <p className="eyebrow">Материал урока</p>
            <h2 className="section-title mt-2">Полный конспект</h2>
            <p className="mt-4 text-sm leading-7 text-slate-700">{article}</p>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <InfoList title="Цели урока" items={goals} />
            <InfoList title="Ключевые идеи" items={keyPoints} />
          </div>

          <div className="panel p-6">
            <p className="eyebrow">Практика</p>
            <h2 className="section-title mt-2">Что сделать по шагам</h2>
            {practiceSteps.length > 0 ? (
              <div className="mt-5 grid gap-3">
                {practiceSteps.map((step, index) => (
                  <div key={`${index}-${step}`} className="flex items-start gap-4 rounded-[24px] bg-slate-50 px-4 py-4">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-white text-sm font-semibold text-slate-700">
                      {index + 1}
                    </div>
                    <p className="text-sm leading-7 text-slate-700">{step}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-500">Практические шаги для этого урока еще загружаются.</p>
            )}
          </div>

          {codePractice && (
            <div className="panel p-6">
              <p className="eyebrow">Кодинг</p>
              <h2 className="section-title mt-2">{codePractice.title}</h2>
              <p className="mt-4 text-sm leading-7 text-slate-700">{codePractice.prompt}</p>

              <div className="mt-5 rounded-[24px] border border-slate-200 bg-slate-950 p-4">
                <pre className="whitespace-pre-wrap text-sm leading-7 text-slate-100 font-mono">{codePractice.starter}</pre>
              </div>

              <div className="mt-4 rounded-[24px] bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Ожидаемый результат</p>
                <p className="mt-2 text-sm leading-7 text-slate-700">{codePractice.expected}</p>
              </div>
            </div>
          )}

          <div className="grid gap-5 lg:grid-cols-2">
            <TextCard title="Домашнее задание" body={homework} />
            <TextCard title="Что будет после урока" body={result} />
          </div>
        </section>

        <aside className="space-y-4">
          <div className="panel p-5">
            <p className="text-sm font-semibold text-slate-950">Навигация</p>
            <div className="mt-4 grid gap-3">
              {previousLessonId ? (
                <button onClick={() => navigate(`/lesson/${previousLessonId}`)} className="btn-outline justify-center">
                  Предыдущий урок
                </button>
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-3 text-sm text-slate-400">
                  Это первый урок трека.
                </div>
              )}

              <button onClick={() => navigate(`/quiz/${lesson.id}`)} className="btn-outline justify-center">
                К тесту
              </button>

              {lesson.hasCodingCheckpoint && (
                <button onClick={() => navigate(`/coding/${lesson.id}`)} className="btn-outline justify-center">
                  К кодинговому заданию
                </button>
              )}

              {nextLessonId && (
                <button onClick={() => navigate(`/lesson/${nextLessonId}`)} className="btn-outline justify-center">
                  Следующий урок
                </button>
              )}
            </div>
          </div>

          <div className="panel p-5">
            <p className="text-sm font-semibold text-slate-950">Дополнительная практика</p>
            <p className="mt-3 text-sm leading-7 text-slate-600">{extraPractice}</p>
          </div>

          <div className="panel p-5">
            <p className="text-sm font-semibold text-slate-950">Оригинальное видео</p>
            {lesson.videoUrl ? (
              <a href={lesson.videoUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex text-sm text-cyan-700 hover:text-cyan-900">
                Открыть на YouTube
              </a>
            ) : (
              <p className="mt-3 text-sm text-slate-500">Ссылка на видео пока недоступна.</p>
            )}
          </div>

          {error && <div className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
        </aside>
      </div>
    </div>
  )
}

function InfoList({ title, items }) {
  return (
    <div className="panel p-6">
      <p className="eyebrow">{title}</p>
      <div className="mt-5 grid gap-3">
        {items.length > 0 ? (
          items.map((item, index) => (
            <div key={`${index}-${item}`} className="rounded-[22px] bg-slate-50 px-4 py-4 text-sm leading-7 text-slate-700">
              {item}
            </div>
          ))
        ) : (
          <p className="text-sm text-slate-500">Этот раздел пока пуст.</p>
        )}
      </div>
    </div>
  )
}

function TextCard({ title, body }) {
  return (
    <div className="panel p-6">
      <p className="eyebrow">{title}</p>
      <p className="mt-4 text-sm leading-7 text-slate-700">{body}</p>
    </div>
  )
}
