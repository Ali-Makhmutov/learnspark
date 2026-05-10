const OPENAI_API_KEY = process.env.OPENAI_API_KEY || ''
const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-5.2'

function cleanJson(text) {
  return text.replace(/```json/g, '').replace(/```/g, '').trim()
}

function buildFallbackHint({ lesson, studentCode, ruleResult }) {
  const missingBlocks = ruleResult.feedback.slice(0, 3)
  const hasAnyCode = studentCode.trim().length > 0

  return {
    provider: 'heuristic',
    model: 'local-rules',
    source: 'fallback',
    summary: hasAnyCode
      ? 'Решение уже похоже на рабочий черновик, но в нем пока не хватает обязательных частей.'
      : 'Пока в поле нет кода, поэтому сначала нужно собрать каркас решения.',
    detectedIssue: missingBlocks[0] || 'Нужно добавить недостающие элементы решения по условию задания.',
    nextStep:
      missingBlocks[0] ||
      `Сначала оформи функцию для задания "${lesson.title}", потом добавь проверку условия и только после этого вызов функции.`,
    encouragement:
      ruleResult.passed
        ? 'Базовая структура выглядит хорошо. Можно отправлять решение на проверку.'
        : 'Двигайся по шагам: каркас функции, логика внутри, затем вызов. Так решение собирается проще.',
  }
}

function buildPrompt({ lesson, challenge, studentCode, ruleResult }) {
  return `
Ты помощник в обучающем приложении по Python.
Нужно дать короткую и полезную подсказку ученику, не выдавая готовое решение целиком.

Верни только JSON без markdown и без пояснений вне JSON.

Формат JSON:
{
  "summary": "краткая оценка текущего состояния решения",
  "detectedIssue": "главная проблема в решении",
  "nextStep": "один следующий конкретный шаг",
  "encouragement": "короткая поддерживающая фраза"
}

Контекст урока:
- Урок: ${lesson.title}
- Кодинговый чекпоинт: ${challenge.title}
- Условие: ${challenge.prompt}

Текущий код ученика:
${studentCode || '(пусто)'}

Результат локальной проверки:
- passed: ${ruleResult.passed ? 'yes' : 'no'}
- feedback: ${ruleResult.feedback.length > 0 ? ruleResult.feedback.join(' | ') : 'нет явных rule-based ошибок'}

Ограничения:
- Не давай готовое полное решение.
- Не пиши длинно.
- Подсказка должна вести ученика к следующему шагу.
- Упоминай Python, если это помогает.
  `.trim()
}

export async function generateCodingHint({ lesson, challenge, studentCode, ruleResult }) {
  const fallback = buildFallbackHint({ lesson, studentCode, ruleResult })

  if (!OPENAI_API_KEY) {
    return {
      ...fallback,
      note: 'OPENAI_API_KEY не задан, поэтому используется локальная эвристическая подсказка.',
    }
  }

  try {
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: OPENAI_MODEL,
        input: buildPrompt({ lesson, challenge, studentCode, ruleResult }),
      }),
    })

    const data = await response.json()
    if (!response.ok) {
      throw new Error(data?.error?.message || 'OpenAI request failed')
    }

    const parsed = JSON.parse(cleanJson(data.output_text || ''))

    return {
      provider: 'openai',
      model: OPENAI_MODEL,
      source: 'ml',
      summary: parsed.summary || fallback.summary,
      detectedIssue: parsed.detectedIssue || fallback.detectedIssue,
      nextStep: parsed.nextStep || fallback.nextStep,
      encouragement: parsed.encouragement || fallback.encouragement,
      note: 'Подсказка сгенерирована через OpenAI Responses API.',
    }
  } catch (error) {
    return {
      ...fallback,
      note: `ML-сервис недоступен, поэтому используется локальная подсказка. Причина: ${error.message}`,
    }
  }
}
