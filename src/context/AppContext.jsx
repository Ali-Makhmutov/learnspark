import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'

const AppContext = createContext(null)
const TOKEN_KEY = 'learnspark-token'

export function AppProvider({ children }) {
  const navigate = useNavigate()
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || '')
  const [user, setUser] = useState(null)
  const [course, setCourse] = useState(null)
  const [stats, setStats] = useState(null)
  const [roadmap, setRoadmap] = useState([])
  const [nextLesson, setNextLesson] = useState(null)
  const [lesson, setLesson] = useState(null)
  const [lessonNavigation, setLessonNavigation] = useState({})
  const [quiz, setQuiz] = useState(null)
  const [codingChallenge, setCodingChallenge] = useState(null)
  const [aiHint, setAiHint] = useState(null)
  const [assistantMessages, setAssistantMessages] = useState([])
  const [loading, setLoading] = useState(false)
  const [bootstrapped, setBootstrapped] = useState(false)
  const [error, setError] = useState('')

  function persistToken(nextToken) {
    setToken(nextToken)
    if (nextToken) localStorage.setItem(TOKEN_KEY, nextToken)
    else localStorage.removeItem(TOKEN_KEY)
  }

  async function authenticate(mode, form) {
    setLoading(true)
    setError('')
    try {
      const response = mode === 'register' ? await api.register(form) : await api.login(form)
      persistToken(response.token)
      setUser(response.user)
      await refreshCourse(response.token)
      navigate('/')
    } catch (authError) {
      setError(authError.message)
    } finally {
      setLoading(false)
      setBootstrapped(true)
    }
  }

  async function logout() {
    if (token) {
      try {
        await api.logout(token)
      } catch (logoutError) {
        console.error(logoutError)
      }
    }

    persistToken('')
    setUser(null)
    setCourse(null)
    setStats(null)
    setRoadmap([])
    setNextLesson(null)
    setLesson(null)
    setQuiz(null)
    setCodingChallenge(null)
    setAiHint(null)
    setAssistantMessages([])
    navigate('/')
  }

  async function refreshCourse(customToken = token) {
    if (!customToken) return null

    setLoading(true)
    setError('')
    try {
      const response = await api.getCourse(customToken)
      setUser(response.user)
      setCourse(response.course)
      setStats(response.stats)
      setRoadmap(response.lessons)
      setNextLesson(response.nextLesson)
      return response
    } catch (courseError) {
      setError(courseError.message)
      if (courseError.message.toLowerCase().includes('session')) {
        persistToken('')
        setUser(null)
      }
      return null
    } finally {
      setLoading(false)
      setBootstrapped(true)
    }
  }

  async function refreshLesson(lessonId) {
    if (!token) return null

    setLoading(true)
    setError('')
    try {
      const response = await api.getLesson(lessonId, token)
      setLesson(response.lesson)
      setLessonNavigation(response.navigation)
      return response.lesson
    } catch (lessonError) {
      setError(lessonError.message)
      setLesson(null)
      return null
    } finally {
      setLoading(false)
    }
  }

  async function completeVideo(lessonId) {
    const response = await api.completeVideo(lessonId, token)
    setStats(response.stats)
    setRoadmap(response.lessons)
    return response
  }

  async function refreshQuiz(lessonId) {
    setLoading(true)
    setError('')
    try {
      const response = await api.getQuiz(lessonId, token)
      setQuiz(response)
      return response
    } catch (quizError) {
      setError(quizError.message)
      setQuiz(null)
      return null
    } finally {
      setLoading(false)
    }
  }

  async function submitQuiz(lessonId, answers) {
    const response = await api.submitQuiz(lessonId, answers, token)
    setStats(response.stats)
    return response
  }

  async function refreshCodingChallenge(lessonId) {
    setLoading(true)
    setError('')
    try {
      const response = await api.getCoding(lessonId, token)
      setCodingChallenge(response)
      setAiHint(response.lastAiHint || null)
      return response
    } catch (codingError) {
      setError(codingError.message)
      setCodingChallenge(null)
      setAiHint(null)
      return null
    } finally {
      setLoading(false)
    }
  }

  async function submitCoding(lessonId, code) {
    return api.submitCoding(lessonId, code, token)
  }

  async function requestAiCodingHint(lessonId, code) {
    const response = await api.requestAiCodingHint(lessonId, code, token)
    setAiHint(response)
    return response
  }

  async function refreshAssistantHistory() {
    if (!token) return []

    try {
      const response = await api.getAssistantHistory(token)
      setAssistantMessages(response.messages || [])
      return response.messages || []
    } catch (assistantError) {
      setError(assistantError.message)
      return []
    }
  }

  async function sendAssistantMessage(payload) {
    const response = await api.sendAssistantMessage(payload, token)
    setAssistantMessages(response.messages || [])
    return response
  }

  useEffect(() => {
    async function bootstrap() {
      if (!token) {
        setBootstrapped(true)
        return
      }

      try {
        const response = await api.me(token)
        setUser(response.user)
        await refreshCourse(token)
      } catch (bootstrapError) {
        persistToken('')
        setBootstrapped(true)
      }
    }

    bootstrap()
  }, [])

  const value = useMemo(
    () => ({
      token,
      user,
      course,
      stats,
      roadmap,
      nextLesson,
      lesson,
      lessonNavigation,
      quiz,
      codingChallenge,
      aiHint,
      assistantMessages,
      loading,
      bootstrapped,
      error,
      isAuthenticated: Boolean(token && user),
      authenticate,
      logout,
      refreshCourse,
      refreshLesson,
      completeVideo,
      refreshQuiz,
      submitQuiz,
      refreshCodingChallenge,
      submitCoding,
      requestAiCodingHint,
      refreshAssistantHistory,
      sendAssistantMessage,
      setError,
    }),
    [
      token,
      user,
      course,
      stats,
      roadmap,
      nextLesson,
      lesson,
      lessonNavigation,
      quiz,
      codingChallenge,
      aiHint,
      assistantMessages,
      loading,
      bootstrapped,
      error,
    ]
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
