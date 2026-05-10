import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useApp } from '../context/AppContext'

export default function Quiz() {
  const { lessonId } = useParams()
  const navigate = useNavigate()
  const { quiz, refreshQuiz, submitQuiz, refreshCourse, loading, error } = useApp()
  const [answers, setAnswers] = useState([])
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    async function load() {
      const data = await refreshQuiz(lessonId)
      if (data) {
        setAnswers(Array.from({ length: data.questions.length }, () => null))
        setResult(null)
      }
    }

    load()
  }, [lessonId])

  function select(questionIndex, optionIndex) {
    setAnswers((current) => current.map((value, index) => (index === questionIndex ? optionIndex : value)))
  }

  async function handleSubmit() {
    if (answers.some((answer) => answer === null)) return

    setBusy(true)
    try {
      const response = await submitQuiz(lessonId, answers)
      setResult(response)
      await refreshCourse()
    } finally {
      setBusy(false)
    }
  }

  if (loading && !quiz) {
    return <div className="page-shell text-sm text-slate-500">Загружаю тест...</div>
  }

  if (!quiz) {
    return <div className="page-shell text-sm text-rose-600">{error || 'Тест недоступен.'}</div>
  }

  const allAnswered = answers.length > 0 && answers.every((answer) => answer !== null)
  const scorePct = result ? Math.round((result.score / result.total) * 100) : 0

  return (
    <div className="page-shell space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow">Lesson quiz</p>
          <h1 className="section-title mt-2">{quiz.title}</h1>
          <p className="section-copy mt-3">Пять вопросов по материалу урока. Неправильные ответы сразу открывают мини-уроки.</p>
        </div>
        <Link to={`/lesson/${lessonId}`} className="btn-outline">
          Назад к уроку
        </Link>
      </div>

      <div className="grid gap-5">
        {quiz.questions.map((question, questionIndex) => (
          <div key={question.id} className="panel p-5">
            <p className="text-sm font-semibold text-slate-950">
              {questionIndex + 1}. {question.question}
            </p>
            <div className="mt-4 grid gap-3">
              {question.options.map((option, optionIndex) => (
                <button
                  key={option}
                  onClick={() => select(questionIndex, optionIndex)}
                  className={`rounded-2xl border px-4 py-3 text-left text-sm transition ${
                    answers[questionIndex] === optionIndex
                      ? 'border-cyan-500 bg-cyan-50 text-cyan-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-cyan-300'
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <button disabled={!allAnswered || busy} onClick={handleSubmit} className="btn-primary">
          {busy ? 'Проверяю...' : 'Завершить тест'}
        </button>
        {result?.needsCodingCheckpoint && (
          <button onClick={() => navigate(`/coding/${lessonId}`)} className="btn-outline">
            Перейти к письменному чекпоинту
          </button>
        )}
      </div>

      {result && (
        <div className="panel p-6">
          <p className="text-sm uppercase tracking-[0.24em] text-slate-400">Результат</p>
          <p className="mt-3 font-display text-5xl text-slate-950">{scorePct}%</p>
          <p className="mt-2 text-sm text-slate-600">
            {result.score} из {result.total} правильных ответов
          </p>

          {result.wrongQuestions.length > 0 ? (
            <div className="mt-6 grid gap-4">
              {result.wrongQuestions.map((item) => (
                <div key={item.id} className="rounded-3xl bg-amber-50 p-5">
                  <p className="text-sm font-semibold text-amber-900">{item.question}</p>
                  <p className="mt-2 text-sm text-slate-700">Правильный ответ: {item.correctAnswer}</p>
                  <p className="mt-2 text-sm text-slate-700">{item.explanation}</p>
                  <div className="mt-4 rounded-2xl bg-white/80 p-4">
                    <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Мини-урок</p>
                    <p className="mt-2 text-sm font-semibold text-slate-900">{item.miniLesson.title}</p>
                    <p className="mt-2 text-sm leading-7 text-slate-700">{item.miniLesson.body}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-6 rounded-3xl bg-emerald-50 p-5 text-sm text-emerald-800">
              Все ответы верные. Материал действительно закреплен.
            </div>
          )}

          {result.needsCodingCheckpoint && (
            <div className="mt-6">
              <Link to={`/coding/${lessonId}`} className="btn-primary">
                Открыть письменный кодинг-тест
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
