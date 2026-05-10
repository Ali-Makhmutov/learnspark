import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useApp } from '../context/AppContext'

export default function CodingCheckpoint() {
  const { lessonId } = useParams()
  const { codingChallenge, aiHint, refreshCodingChallenge, submitCoding, requestAiCodingHint, refreshCourse, loading, error } = useApp()
  const [code, setCode] = useState('')
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)
  const [hintBusy, setHintBusy] = useState(false)

  useEffect(() => {
    async function load() {
      const data = await refreshCodingChallenge(lessonId)
      setCode(data?.starterCode || '')
      setResult(data?.passed ? { passed: true, feedback: data.feedback, hint: 'Чекпоинт уже зачтен.' } : null)
    }

    load()
  }, [lessonId])

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    try {
      const response = await submitCoding(lessonId, code)
      setResult(response)
      await refreshCourse()
    } finally {
      setBusy(false)
    }
  }

  async function handleAiHint() {
    setHintBusy(true)
    try {
      await requestAiCodingHint(lessonId, code)
    } finally {
      setHintBusy(false)
    }
  }

  if (loading && !codingChallenge) {
    return <div className="page-shell text-sm text-slate-500">Загружаю кодинговый чекпоинт...</div>
  }

  if (!codingChallenge) {
    return <div className="page-shell text-sm text-rose-600">{error || 'Чекпоинт не найден.'}</div>
  }

  return (
    <div className="page-shell space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow">Coding checkpoint</p>
          <h1 className="section-title mt-2">{codingChallenge.title}</h1>
          <p className="section-copy mt-3 max-w-3xl">{codingChallenge.prompt}</p>
        </div>
        <Link to={`/lesson/${lessonId}`} className="btn-outline">
          Назад к уроку
        </Link>
      </div>

      <form onSubmit={handleSubmit} className="panel p-5 md:p-7">
        <label className="block">
          <span className="block text-sm font-semibold text-slate-950 mb-3">Твой ответ</span>
          <textarea
            value={code}
            onChange={(event) => setCode(event.target.value)}
            className="h-[360px] w-full rounded-3xl border border-slate-200 bg-slate-950 p-4 font-mono text-sm text-slate-100 outline-none focus:border-cyan-500"
          />
        </label>

        <div className="mt-3 rounded-2xl bg-slate-50 px-4 py-3 text-sm leading-7 text-slate-600">
          ML здесь работает как дополнительный слой: обычная проверка решения остается, а AI дает пояснение, в чем проблема и какой шаг сделать дальше.
        </div>

        <div className="flex flex-wrap gap-3 mt-5">
          <button disabled={busy} className="btn-primary">
            {busy ? 'Проверяю...' : 'Проверить решение'}
          </button>
          <button type="button" onClick={handleAiHint} disabled={hintBusy || !code.trim()} className="btn-outline">
            {hintBusy ? 'Думаю над подсказкой...' : 'Получить AI-подсказку'}
          </button>
          <Link to={`/quiz/${lessonId}`} className="btn-outline">
            Вернуться к тесту
          </Link>
        </div>
      </form>

      {result && (
        <div className={`rounded-3xl p-5 ${result.passed ? 'bg-emerald-50' : 'bg-amber-50'}`}>
          <p className={`text-sm font-semibold ${result.passed ? 'text-emerald-700' : 'text-amber-800'}`}>
            {result.passed ? 'Чекпоинт зачтен' : 'Нужно доработать решение'}
          </p>
          <p className="mt-2 text-sm leading-7 text-slate-700">{result.hint}</p>
          {result.feedback?.length > 0 && (
            <div className="mt-4 grid gap-3">
              {result.feedback.map((item) => (
                <div key={item} className="rounded-2xl bg-white/70 px-4 py-3 text-sm text-slate-700">
                  {item}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {aiHint && (
        <div className="rounded-3xl bg-sky-50 p-5">
          <p className="text-sm font-semibold text-sky-800">AI-подсказка по решению</p>
          <p className="mt-2 text-sm leading-7 text-slate-700">{aiHint.summary}</p>

          <div className="mt-4 grid gap-3">
            <div className="rounded-2xl bg-white/80 px-4 py-3">
              <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Что видно по коду</p>
              <p className="mt-2 text-sm text-slate-700">{aiHint.detectedIssue}</p>
            </div>
            <div className="rounded-2xl bg-white/80 px-4 py-3">
              <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Следующий шаг</p>
              <p className="mt-2 text-sm text-slate-700">{aiHint.nextStep}</p>
            </div>
            <div className="rounded-2xl bg-white/80 px-4 py-3">
              <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Поддержка</p>
              <p className="mt-2 text-sm text-slate-700">{aiHint.encouragement}</p>
            </div>
          </div>

          {aiHint.note && <p className="mt-4 text-xs leading-6 text-slate-500">{aiHint.note}</p>}
        </div>
      )}
    </div>
  )
}
