import 'dotenv/config'
import crypto from 'crypto'
import express from 'express'
import cors from 'cors'
import bcrypt from 'bcryptjs'
import { all, get, initDb, run } from './db.js'
import { course, lessons } from './seedData.js'
import { additionalLessons, additionalTracks } from './additionalTracks.js'
import { generateCodingHint } from './services/mlService.js'
import { generateAssistantReply } from './services/assistantService.js'
import { getLessonEnrichment } from './lessonEnrichment.js'

const app = express()
const PORT = 3001
const tracks = [
  { ...course, order: 0 },
  ...additionalTracks.map((track, index) => ({ ...track, order: index + 1 })),
]
const allLessons = [
  ...lessons.map((lesson) => ({ ...lesson, trackId: course.id })),
  ...additionalLessons,
].sort((a, b) => {
  const leftTrack = tracks.find((track) => track.id === a.trackId)?.order ?? 0
  const rightTrack = tracks.find((track) => track.id === b.trackId)?.order ?? 0
  if (leftTrack !== rightTrack) return leftTrack - rightTrack
  return a.position - b.position
})
const lessonsByTrack = new Map(
  tracks.map((track) => [track.id, allLessons.filter((lesson) => lesson.trackId === track.id).sort((a, b) => a.position - b.position)])
)
const trackById = new Map(tracks.map((track) => [track.id, track]))
const platformCourse = {
  id: 'learnspark-platform',
  title: 'LearnSpark',
  description: 'Несколько полноценных треков с реальным прогрессом пользователя, тестами, видео и практикой.',
  tracks: tracks.map(({ order, ...track }) => track),
}

await initDb()

app.use(cors())
app.use(express.json())

function publicLesson(lesson, progress) {
  const track = trackById.get(lesson.trackId)
  return {
    id: lesson.id,
    trackId: lesson.trackId,
    trackTitle: track?.title || 'Track',
    position: lesson.position,
    title: lesson.title,
    summary: lesson.summary,
    durationMinutes: lesson.durationMinutes,
    videoTitle: lesson.videoTitle,
    videoUrl: lesson.videoUrl,
    embedUrl: lesson.embedUrl,
    hasCodingCheckpoint: Boolean(lesson.codingChallenge),
    progress: {
      videoCompleted: Boolean(progress?.video_completed),
      quizCompleted: progress?.quiz_score !== null && progress?.quiz_score !== undefined,
      quizScore: progress?.quiz_score ?? null,
      quizTotal: progress?.quiz_total ?? lesson.quiz.length,
      codingPassed: Boolean(progress?.coding_passed),
    },
  }
}

function isLessonComplete(lesson, progress) {
  if (!progress?.video_completed) return false
  if (progress?.quiz_score === null || progress?.quiz_score === undefined) return false
  if (lesson.codingChallenge && !progress?.coding_passed) return false
  return true
}

function hasQuizProgress(progress) {
  return progress?.quiz_score !== null && progress?.quiz_score !== undefined
}

function getTrackLessons(trackId) {
  return lessonsByTrack.get(trackId) || []
}

function buildRoadmap(progressMap) {
  return allLessons.map((lesson) => {
    const progress = progressMap.get(lesson.id)
    const trackLessons = getTrackLessons(lesson.trackId)
    const previousLesson = trackLessons[lesson.position - 2]
    const previousComplete = previousLesson ? isLessonComplete(previousLesson, progressMap.get(previousLesson.id)) : true
    const completed = isLessonComplete(lesson, progress)
    const unlocked = previousComplete
    let state = 'locked'

    if (completed) state = 'complete'
    else if (unlocked && (progress?.video_completed || hasQuizProgress(progress) || progress?.coding_passed)) state = 'in_progress'
    else if (unlocked) state = 'ready'

    return { ...publicLesson(lesson, progress), unlocked, completed, state }
  })
}

function buildStats(progressMap) {
  const completedLessons = allLessons.filter((lesson) => isLessonComplete(lesson, progressMap.get(lesson.id))).length
  const quizAttempts = Array.from(progressMap.values()).filter((row) => row.quiz_score !== null && row.quiz_score !== undefined)
  const codingPassed = Array.from(progressMap.values()).filter((row) => row.coding_passed).length
  const videoCompleted = Array.from(progressMap.values()).filter((row) => row.video_completed).length
  const minutesLearned = allLessons
    .filter((lesson) => progressMap.get(lesson.id)?.video_completed)
    .reduce((sum, lesson) => sum + lesson.durationMinutes, 0)

  const avgQuizScore = quizAttempts.length
    ? Math.round(
        quizAttempts.reduce((sum, row) => sum + Math.round((row.quiz_score / row.quiz_total) * 100), 0) / quizAttempts.length
      )
    : 0
  const trackStats = tracks.map((track) => {
    const trackLessons = getTrackLessons(track.id)
    const completed = trackLessons.filter((lesson) => isLessonComplete(lesson, progressMap.get(lesson.id))).length
    const unlocked = trackLessons.filter((lesson) => {
      const previousLesson = trackLessons[lesson.position - 2]
      return previousLesson ? isLessonComplete(previousLesson, progressMap.get(previousLesson.id)) : true
    }).length
    const nextLesson = trackLessons.find((lesson) => {
      const progress = progressMap.get(lesson.id)
      const previousLesson = trackLessons[lesson.position - 2]
      const unlockedLesson = previousLesson ? isLessonComplete(previousLesson, progressMap.get(previousLesson.id)) : true
      return unlockedLesson && !isLessonComplete(lesson, progress)
    }) || null

    return {
      id: track.id,
      title: track.title,
      totalLessons: trackLessons.length,
      completedLessons: completed,
      unlockedLessons: unlocked,
      progressPercent: Math.round((completed / trackLessons.length) * 100),
      nextLesson: nextLesson ? { id: nextLesson.id, title: nextLesson.title, position: nextLesson.position } : null,
    }
  })

  return {
    completedLessons,
    totalLessons: allLessons.length,
    quizAttempts: quizAttempts.length,
    codingPassed,
    videoCompleted,
    minutesLearned,
    averageQuizScore: avgQuizScore,
    progressPercent: Math.round((completedLessons / allLessons.length) * 100),
    trackStats,
  }
}

async function getProgressMap(userId) {
  const rows = await all(`SELECT * FROM lesson_progress WHERE user_id = ?`, [userId])
  return new Map(rows.map((row) => [row.lesson_id, row]))
}

async function ensureProgressRow(userId, lessonId) {
  await run(
    `
      INSERT INTO lesson_progress (user_id, lesson_id)
      VALUES (?, ?)
      ON CONFLICT(user_id, lesson_id) DO NOTHING
    `,
    [userId, lessonId]
  )

  return get(`SELECT * FROM lesson_progress WHERE user_id = ? AND lesson_id = ?`, [userId, lessonId])
}

function findLessonOrThrow(lessonId) {
  const lesson = allLessons.find((item) => item.id === Number(lessonId))
  if (!lesson) {
    const error = new Error('Lesson not found')
    error.status = 404
    throw error
  }
  return lesson
}

function sanitizeQuiz(lesson) {
  return lesson.quiz.map((item, index) => ({
    id: index + 1,
    question: item.question,
    options: item.options,
  }))
}

function evaluateCodingChallenge(challenge, code) {
  const normalized = code.toLowerCase()
  const feedback = []

  for (const rule of challenge.rules) {
    if (rule.type === 'includes' && !normalized.includes(rule.value.toLowerCase())) {
      feedback.push(rule.hint)
    }
  }

  return {
    passed: feedback.length === 0,
    feedback,
    primaryHint: feedback[0] ?? challenge.successMessage,
  }
}

function buildLessonDetail(lesson, progress) {
  const enrichment = getLessonEnrichment(lesson.id)
  return {
    ...publicLesson(lesson, progress),
    article: lesson.article,
    quizCount: lesson.quiz.length,
    goals: lesson.goals || enrichment.goals,
    keyPoints: lesson.keyPoints || enrichment.keyPoints,
    practiceSteps: lesson.practiceSteps || enrichment.practiceSteps,
    homework: lesson.homework || enrichment.homework,
    result: lesson.result || enrichment.result,
    extraPractice: lesson.extraPractice || enrichment.extraPractice,
    codePractice: lesson.codePractice || enrichment.codePractice,
    codingChallenge: lesson.codingChallenge
      ? {
          title: lesson.codingChallenge.title,
          prompt: lesson.codingChallenge.prompt,
          starterCode: lesson.codingChallenge.starterCode,
        }
      : null,
  }
}

async function getLatestAiHint(userId, lessonId) {
  const row = await get(
    `
      SELECT provider, model, source, feedback_json, created_at
      FROM ml_feedback
      WHERE user_id = ? AND lesson_id = ?
      ORDER BY id DESC
      LIMIT 1
    `,
    [userId, lessonId]
  )

  if (!row) return null

  return {
    provider: row.provider,
    model: row.model,
    source: row.source,
    createdAt: row.created_at,
    ...JSON.parse(row.feedback_json),
  }
}

async function getAssistantHistory(userId, limit = 12) {
  const rows = await all(
    `
      SELECT id, role, content, provider, model, source, route_path, lesson_id, created_at
      FROM assistant_messages
      WHERE user_id = ?
      ORDER BY id DESC
      LIMIT ?
    `,
    [userId, limit]
  )

  return rows.reverse().map((row) => ({
    id: row.id,
    role: row.role,
    content: row.content,
    provider: row.provider,
    model: row.model,
    source: row.source,
    routePath: row.route_path,
    lessonId: row.lesson_id,
    createdAt: row.created_at,
  }))
}

async function saveAssistantMessage(userId, message) {
  const result = await run(
    `
      INSERT INTO assistant_messages (user_id, role, content, provider, model, source, route_path, lesson_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `,
    [
      userId,
      message.role,
      message.content,
      message.provider || 'local',
      message.model || 'fallback',
      message.source || 'fallback',
      message.routePath || null,
      message.lessonId || null,
    ]
  )

  return {
    id: result.lastID,
    role: message.role,
    content: message.content,
    provider: message.provider || 'local',
    model: message.model || 'fallback',
    source: message.source || 'fallback',
    routePath: message.routePath || null,
    lessonId: message.lessonId || null,
    createdAt: new Date().toISOString(),
  }
}

async function assertLessonUnlocked(userId, lessonId) {
  const progressMap = await getProgressMap(userId)
  const roadmap = buildRoadmap(progressMap)
  const roadmapItem = roadmap.find((item) => item.id === lessonId)

  if (!roadmapItem?.unlocked) {
    const error = new Error('Сначала заверши предыдущий урок.')
    error.status = 403
    throw error
  }

  return { progressMap, roadmapItem }
}

async function authMiddleware(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.replace('Bearer ', '').trim()

  if (!token) {
    return res.status(401).json({ message: 'Unauthorized' })
  }

  const session = await get(
    `
      SELECT sessions.token, users.id, users.name, users.email
      FROM sessions
      JOIN users ON users.id = sessions.user_id
      WHERE sessions.token = ?
    `,
    [token]
  )

  if (!session) {
    return res.status(401).json({ message: 'Session expired' })
  }

  req.user = { id: session.id, name: session.name, email: session.email, token: session.token }
  next()
}

app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Заполни имя, почту и пароль.' })
  }

  if (password.length < 6) {
    return res.status(400).json({ message: 'Пароль должен быть не короче 6 символов.' })
  }

  const normalizedEmail = email.trim().toLowerCase()
  const existing = await get(`SELECT id FROM users WHERE email = ?`, [normalizedEmail])
  if (existing) {
    return res.status(409).json({ message: 'Пользователь с этой почтой уже существует.' })
  }

  const passwordHash = await bcrypt.hash(password, 10)
  const result = await run(`INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)`, [name.trim(), normalizedEmail, passwordHash])

  const token = crypto.randomBytes(24).toString('hex')
  await run(`INSERT INTO sessions (token, user_id) VALUES (?, ?)`, [token, result.lastID])

  res.status(201).json({
    token,
    user: { id: result.lastID, name: name.trim(), email: normalizedEmail },
  })
})

app.post('/api/auth/login', async (req, res) => {
  const user = await get(`SELECT * FROM users WHERE email = ?`, [req.body.email?.trim().toLowerCase()])

  if (!user) {
    return res.status(401).json({ message: 'Почта или пароль неверны.' })
  }

  const isValid = await bcrypt.compare(req.body.password || '', user.password_hash)
  if (!isValid) {
    return res.status(401).json({ message: 'Почта или пароль неверны.' })
  }

  const token = crypto.randomBytes(24).toString('hex')
  await run(`INSERT INTO sessions (token, user_id) VALUES (?, ?)`, [token, user.id])

  res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email },
  })
})

app.get('/api/auth/me', authMiddleware, async (req, res) => {
  res.json({ user: req.user })
})

app.post('/api/auth/logout', authMiddleware, async (req, res) => {
  await run(`DELETE FROM sessions WHERE token = ?`, [req.user.token])
  res.json({ ok: true })
})

app.get('/api/course', authMiddleware, async (req, res) => {
  const progressMap = await getProgressMap(req.user.id)
  const roadmap = buildRoadmap(progressMap)
  const stats = buildStats(progressMap)
  const nextLesson = roadmap.find((lesson) => lesson.unlocked && !lesson.completed) || roadmap[0]

  res.json({
    course: platformCourse,
    stats,
    nextLesson,
    lessons: roadmap,
    user: req.user,
  })
})

app.get('/api/lessons/:lessonId', authMiddleware, async (req, res) => {
  const lesson = findLessonOrThrow(req.params.lessonId)
  const { progressMap } = await assertLessonUnlocked(req.user.id, lesson.id)
  const trackLessons = getTrackLessons(lesson.trackId)

  const progress = progressMap.get(lesson.id)
  res.json({
    lesson: buildLessonDetail(lesson, progress),
    navigation: {
      previousLessonId: trackLessons[lesson.position - 2]?.id || null,
      nextLessonId: trackLessons[lesson.position]?.id || null,
    },
  })
})

app.post('/api/lessons/:lessonId/video-complete', authMiddleware, async (req, res) => {
  const lesson = findLessonOrThrow(req.params.lessonId)
  await assertLessonUnlocked(req.user.id, lesson.id)
  await ensureProgressRow(req.user.id, lesson.id)

  await run(
    `
      UPDATE lesson_progress
      SET video_completed = 1, updated_at = CURRENT_TIMESTAMP
      WHERE user_id = ? AND lesson_id = ?
    `,
    [req.user.id, lesson.id]
  )

  const progressMap = await getProgressMap(req.user.id)
  res.json({
    ok: true,
    stats: buildStats(progressMap),
    lessons: buildRoadmap(progressMap),
  })
})

app.get('/api/quizzes/:lessonId', authMiddleware, async (req, res) => {
  const lesson = findLessonOrThrow(req.params.lessonId)
  await assertLessonUnlocked(req.user.id, lesson.id)
  res.json({
    lessonId: lesson.id,
    title: lesson.title,
    questions: sanitizeQuiz(lesson),
  })
})

app.post('/api/quizzes/:lessonId/submit', authMiddleware, async (req, res) => {
  const lesson = findLessonOrThrow(req.params.lessonId)
  await assertLessonUnlocked(req.user.id, lesson.id)
  const answers = Array.isArray(req.body.answers) ? req.body.answers : []

  if (answers.length !== lesson.quiz.length) {
    return res.status(400).json({ message: 'Нужно ответить на все 5 вопросов.' })
  }

  await ensureProgressRow(req.user.id, lesson.id)

  let score = 0
  const wrongQuestions = []

  lesson.quiz.forEach((item, index) => {
    if (answers[index] === item.answer) {
      score += 1
      return
    }

    wrongQuestions.push({
      id: index + 1,
      question: item.question,
      correctAnswer: item.options[item.answer],
      explanation: item.explanation,
      miniLesson: {
        title: item.miniLessonTitle,
        body: item.miniLessonBody,
      },
    })
  })

  await run(
    `
      UPDATE lesson_progress
      SET quiz_score = ?, quiz_total = ?, quiz_completed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
      WHERE user_id = ? AND lesson_id = ?
    `,
    [score, lesson.quiz.length, req.user.id, lesson.id]
  )

  await run(
    `
      INSERT INTO quiz_attempts (user_id, lesson_id, score, total, answers_json, wrong_json)
      VALUES (?, ?, ?, ?, ?, ?)
    `,
    [req.user.id, lesson.id, score, lesson.quiz.length, JSON.stringify(answers), JSON.stringify(wrongQuestions)]
  )

  const progressMap = await getProgressMap(req.user.id)
  res.json({
    score,
    total: lesson.quiz.length,
    wrongQuestions,
    needsCodingCheckpoint: Boolean(lesson.codingChallenge),
    progress: buildRoadmap(progressMap).find((item) => item.id === lesson.id),
    stats: buildStats(progressMap),
  })
})

app.get('/api/coding/:lessonId', authMiddleware, async (req, res) => {
  const lesson = findLessonOrThrow(req.params.lessonId)
  if (!lesson.codingChallenge) {
    return res.status(404).json({ message: 'Для этого урока нет письменного кодинг-теста.' })
  }

  await assertLessonUnlocked(req.user.id, lesson.id)
  const progress = await ensureProgressRow(req.user.id, lesson.id)
  if (progress.quiz_score === null || progress.quiz_score === undefined) {
    return res.status(403).json({ message: 'Сначала заверши тест по уроку.' })
  }

  res.json({
    lessonId: lesson.id,
    title: lesson.codingChallenge.title,
    prompt: lesson.codingChallenge.prompt,
    starterCode: progress.coding_last_submission || lesson.codingChallenge.starterCode,
    passed: Boolean(progress.coding_passed),
    feedback: progress.coding_feedback ? JSON.parse(progress.coding_feedback) : [],
    lastAiHint: await getLatestAiHint(req.user.id, lesson.id),
  })
})

app.post('/api/coding/:lessonId/submit', authMiddleware, async (req, res) => {
  const lesson = findLessonOrThrow(req.params.lessonId)
  if (!lesson.codingChallenge) {
    return res.status(404).json({ message: 'Для этого урока нет письменного кодинг-теста.' })
  }

  await assertLessonUnlocked(req.user.id, lesson.id)
  const progress = await ensureProgressRow(req.user.id, lesson.id)
  if (progress.quiz_score === null || progress.quiz_score === undefined) {
    return res.status(403).json({ message: 'Сначала заверши тест по уроку.' })
  }

  const code = `${req.body.code || ''}`.trim()
  if (!code) {
    return res.status(400).json({ message: 'Нужно отправить текст решения.' })
  }

  const result = evaluateCodingChallenge(lesson.codingChallenge, code)

  await run(
    `
      UPDATE lesson_progress
      SET coding_passed = ?, coding_feedback = ?, coding_last_submission = ?, coding_completed_at = CASE WHEN ? = 1 THEN CURRENT_TIMESTAMP ELSE coding_completed_at END, updated_at = CURRENT_TIMESTAMP
      WHERE user_id = ? AND lesson_id = ?
    `,
    [result.passed ? 1 : 0, JSON.stringify(result.feedback), code, result.passed ? 1 : 0, req.user.id, lesson.id]
  )

  await run(
    `
      INSERT INTO coding_attempts (user_id, lesson_id, code, passed, feedback_json)
      VALUES (?, ?, ?, ?, ?)
    `,
    [req.user.id, lesson.id, code, result.passed ? 1 : 0, JSON.stringify(result.feedback)]
  )

  const progressMap = await getProgressMap(req.user.id)
  res.json({
    passed: result.passed,
    hint: result.primaryHint,
    feedback: result.feedback,
    stats: buildStats(progressMap),
    lessons: buildRoadmap(progressMap),
  })
})

app.post('/api/coding/:lessonId/ai-hint', authMiddleware, async (req, res) => {
  const lesson = findLessonOrThrow(req.params.lessonId)
  if (!lesson.codingChallenge) {
    return res.status(404).json({ message: 'Для этого урока нет письменного кодинг-теста.' })
  }

  await assertLessonUnlocked(req.user.id, lesson.id)
  const progress = await ensureProgressRow(req.user.id, lesson.id)
  if (progress.quiz_score === null || progress.quiz_score === undefined) {
    return res.status(403).json({ message: 'Сначала заверши тест по уроку.' })
  }

  const studentCode = `${req.body.code || progress.coding_last_submission || ''}`.trim()
  if (!studentCode) {
    return res.status(400).json({ message: 'Сначала добавь свой код, а потом запрашивай AI-подсказку.' })
  }

  const ruleResult = evaluateCodingChallenge(lesson.codingChallenge, studentCode)
  const hint = await generateCodingHint({
    lesson,
    challenge: lesson.codingChallenge,
    studentCode,
    ruleResult,
  })

  await run(
    `
      INSERT INTO ml_feedback (user_id, lesson_id, provider, model, source, student_code, rule_feedback_json, feedback_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `,
    [
      req.user.id,
      lesson.id,
      hint.provider,
      hint.model,
      hint.source,
      studentCode,
      JSON.stringify(ruleResult.feedback),
      JSON.stringify(hint),
    ]
  )

  await run(
    `
      UPDATE lesson_progress
      SET coding_last_submission = ?, updated_at = CURRENT_TIMESTAMP
      WHERE user_id = ? AND lesson_id = ?
    `,
    [studentCode, req.user.id, lesson.id]
  )

  res.json(hint)
})

app.get('/api/assistant/history', authMiddleware, async (req, res) => {
  const history = await getAssistantHistory(req.user.id)
  res.json({ messages: history })
})

app.post('/api/assistant/chat', authMiddleware, async (req, res) => {
  const message = `${req.body.message || ''}`.trim()
  const routePath = `${req.body.routePath || '/'}`.slice(0, 200)
  const lessonId = req.body.lessonId ? Number(req.body.lessonId) : null

  if (!message) {
    return res.status(400).json({ message: 'Нужно написать сообщение ассистенту.' })
  }

  const progressMap = await getProgressMap(req.user.id)
  const stats = buildStats(progressMap)
  const recentMessages = await getAssistantHistory(req.user.id, 10)
  const currentLesson = lessonId ? buildLessonDetail(findLessonOrThrow(lessonId), progressMap.get(lessonId)) : null

  const userMessage = await saveAssistantMessage(req.user.id, {
    role: 'user',
    content: message,
    provider: 'client',
    model: 'client',
    source: 'user',
    routePath,
    lessonId,
  })

  const assistant = await generateAssistantReply({
    user: req.user,
    course: platformCourse,
    stats,
    currentLesson,
    routePath,
    recentMessages,
    message,
  })

  const assistantMessage = await saveAssistantMessage(req.user.id, {
    role: 'assistant',
    content: assistant.reply,
    provider: assistant.provider,
    model: assistant.model,
    source: assistant.source,
    routePath,
    lessonId,
  })

  res.json({
    userMessage,
    assistantMessage: {
      ...assistantMessage,
      note: assistant.note,
    },
    messages: [...recentMessages, userMessage, { ...assistantMessage, note: assistant.note }],
  })
})

app.use((error, req, res, next) => {
  const status = error.status || 500
  res.status(status).json({ message: error.message || 'Server error' })
})

app.listen(PORT, () => {
  console.log(`LearnSpark API listening on http://localhost:${PORT}`)
})
