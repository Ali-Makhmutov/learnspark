import { Navigate, Route, Routes } from 'react-router-dom'
import { AppProvider, useApp } from './context/AppContext'
import Topbar from './components/layout/Topbar'
import Sidebar from './components/layout/Sidebar'
import AssistantWidget from './components/assistant/AssistantWidget'
import Auth from './pages/Auth'
import MainMenu from './pages/MainMenu'
import MyLessons from './pages/MyLessons'
import Cabinet from './pages/Cabinet'
import Lesson from './pages/Lesson'
import Quiz from './pages/Quiz'
import CodingCheckpoint from './pages/CodingCheckpoint'

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  )
}

function AppShell() {
  const { authenticate, bootstrapped, error, isAuthenticated, loading } = useApp()

  if (!bootstrapped && !isAuthenticated) {
    return <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">Загрузка...</div>
  }

  if (!isAuthenticated) {
    return <Auth onSubmit={authenticate} loading={loading} error={error} />
  }

  return (
    <div className="min-h-screen bg-app">
      <Topbar />
      <div className="flex min-h-[calc(100vh-76px)]">
        <Sidebar />
        <main className="flex-1 overflow-y-auto">
          <Routes>
            <Route path="/" element={<MainMenu />} />
            <Route path="/my-lessons" element={<MyLessons />} />
            <Route path="/cabinet" element={<Cabinet />} />
            <Route path="/lesson/:lessonId" element={<Lesson />} />
            <Route path="/quiz/:lessonId" element={<Quiz />} />
            <Route path="/coding/:lessonId" element={<CodingCheckpoint />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
      <AssistantWidget />
    </div>
  )
}
