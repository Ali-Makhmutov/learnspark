const AI_PROVIDER = (process.env.AI_PROVIDER || '').trim().toLowerCase()
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || ''
const OPENAI_MODEL = process.env.OPENAI_ASSISTANT_MODEL || process.env.OPENAI_MODEL || 'gpt-5.2'
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || ''
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash'

function truncate(text, maxLength = 400) {
  if (!text) return ''
  return text.length > maxLength ? `${text.slice(0, maxLength)}...` : text
}

function buildFallbackReply({ message, stats, currentLesson }) {
  const normalized = message.toLowerCase()

  if (normalized.includes('тест')) {
    return {
      provider: 'heuristic',
      model: 'local-assistant',
      source: 'fallback',
      reply:
        'Если вопрос про тест, начни с конспекта урока и ключевых идей, потом вернись к ошибочным вопросам. Я могу помочь разобрать конкретный вопрос, если ты пришлешь его текст.',
    }
  }

  if (normalized.includes('код') || normalized.includes('error') || normalized.includes('ошиб')) {
    return {
      provider: 'heuristic',
      model: 'local-assistant',
      source: 'fallback',
      reply: currentLesson
        ? `Похоже, ты решаешь задачу из урока "${currentLesson.title}". Пришли свой код или текст ошибки, и я помогу шаг за шагом найти проблему.`
        : 'Пришли код или точный текст ошибки, и я помогу разобрать проблему по шагам без лишней воды.',
    }
  }

  if (normalized.includes('урок') || normalized.includes('не понимаю') || normalized.includes('объясни')) {
    return {
      provider: 'heuristic',
      model: 'local-assistant',
      source: 'fallback',
      reply: currentLesson
        ? `Я могу объяснить текущий урок "${currentLesson.title}" проще, разбить тему на шаги или дать короткий пример. Напиши, какой момент непонятен.`
        : 'Я могу объяснить тему проще, дать короткий пример или помочь составить план обучения по текущему курсу. Напиши, что именно вызывает трудность.',
    }
  }

  return {
    provider: 'heuristic',
    model: 'local-assistant',
    source: 'fallback',
    reply:
      `Я могу помочь с уроками, тестами, кодом, ошибками и планом обучения. ` +
      `Сейчас у тебя завершено ${stats.completedLessons} из ${stats.totalLessons} уроков. ` +
      `Если хочешь, можем разобрать конкретную задачу или тему прямо сейчас.`,
  }
}

function buildContextBlock({ user, course, stats, currentLesson, routePath }) {
  const trackSummary = (stats.trackStats || [])
    .map((track) => `- ${track.title}: ${track.completedLessons}/${track.totalLessons} уроков, ${track.progressPercent}%`)
    .join('\n')

  return `
Контекст пользователя:
- Имя: ${user.name}
- Почта: ${user.email}
- Платформа: ${course.title}
- Общий прогресс: ${stats.progressPercent}%
- Завершено уроков: ${stats.completedLessons} из ${stats.totalLessons}
- Средний балл тестов: ${stats.averageQuizScore}%
- Текущий путь на сайте: ${routePath || '/'}
- Текущий урок: ${currentLesson ? `${currentLesson.trackTitle} / ${currentLesson.title}` : 'не открыт'}

Прогресс по курсам:
${trackSummary || '- пока нет данных'}
  `.trim()
}

function buildSystemInstruction({ user, course, stats, currentLesson, routePath }) {
  return `
Ты встроенный AI-ассистент учебной платформы LearnSpark.
Отвечай на русском языке.
Будь полезным, теплым и конкретным.
Помогай по учебе, коду, тестам, ошибкам, навигации по сайту и плану обучения.
Если пользователь просит помощь с кодом, не спеши выдавать целиком готовое решение без необходимости: сначала объясни ход мысли, ошибку или следующий шаг.
Если вопрос про платформу, отвечай с учетом текущего контекста пользователя.
Если вопрос общий, все равно отвечай полезно и по делу.
Отвечай естественно и без JSON.
Держи ответ компактным, но полезным.
Если уместно, дай 2-4 понятных шага.
Если не хватает данных, мягко попроси прислать код, текст ошибки или уточнение.

${buildContextBlock({ user, course, stats, currentLesson, routePath })}
  `.trim()
}

function buildOpenAIPrompt({ user, course, stats, currentLesson, routePath, recentMessages, message }) {
  const history = recentMessages
    .map((item) => `${item.role === 'user' ? 'Пользователь' : 'Ассистент'}: ${truncate(item.content, 600)}`)
    .join('\n')

  return `
${buildSystemInstruction({ user, course, stats, currentLesson, routePath })}

Последние сообщения диалога:
${history || 'История пока пустая.'}

Новое сообщение пользователя:
${message}
  `.trim()
}

function buildGeminiContents(recentMessages, message) {
  const history = (recentMessages || [])
    .filter((item) => item?.content)
    .map((item) => ({
      role: item.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: truncate(item.content, 2000) }],
    }))

  history.push({
    role: 'user',
    parts: [{ text: message }],
  })

  return history
}

function extractGeminiText(data) {
  const parts = data?.candidates?.[0]?.content?.parts || []
  return parts
    .map((part) => part?.text || '')
    .join('\n')
    .trim()
}

async function callOpenAI(payload) {
  const response = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: OPENAI_MODEL,
      input: buildOpenAIPrompt(payload),
    }),
  })

  const data = await response.json()
  if (!response.ok) {
    throw new Error(data?.error?.message || 'OpenAI request failed')
  }

  const reply = (data.output_text || '').trim()
  if (!reply) {
    throw new Error('Assistant response was empty')
  }

  return {
    provider: 'openai',
    model: OPENAI_MODEL,
    source: 'ml',
    reply,
    note: 'Ответ сгенерирован через OpenAI Responses API.',
  }
}

async function callGemini(payload) {
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': GEMINI_API_KEY,
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: buildSystemInstruction(payload) }],
      },
      contents: buildGeminiContents(payload.recentMessages, payload.message),
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 1024,
      },
    }),
  })

  const data = await response.json()
  if (!response.ok) {
    throw new Error(data?.error?.message || 'Gemini request failed')
  }

  const reply = extractGeminiText(data)
  if (!reply) {
    throw new Error('Assistant response was empty')
  }

  return {
    provider: 'gemini',
    model: GEMINI_MODEL,
    source: 'ml',
    reply,
    note: 'Ответ сгенерирован через Gemini API.',
  }
}

function resolveProvider() {
  if (AI_PROVIDER === 'gemini') return 'gemini'
  if (AI_PROVIDER === 'openai') return 'openai'
  if (GEMINI_API_KEY) return 'gemini'
  if (OPENAI_API_KEY) return 'openai'
  return 'fallback'
}

export async function generateAssistantReply(payload) {
  const fallback = buildFallbackReply(payload)
  const provider = resolveProvider()

  if (provider === 'fallback') {
    return {
      ...fallback,
      note: 'API-ключ для Gemini или OpenAI не задан, поэтому ассистент работает в локальном fallback-режиме.',
    }
  }

  try {
    if (provider === 'gemini') {
      if (!GEMINI_API_KEY) {
        throw new Error('GEMINI_API_KEY is missing')
      }

      return await callGemini(payload)
    }

    if (!OPENAI_API_KEY) {
      throw new Error('OPENAI_API_KEY is missing')
    }

    return await callOpenAI(payload)
  } catch (error) {
    return {
      ...fallback,
      note: `ML-сервис временно недоступен, поэтому ассистент ответил локально. Причина: ${error.message}`,
    }
  }
}
