import { Link } from 'react-router-dom'
import { useApp } from '../../context/AppContext'

export default function Topbar() {
  const { user, nextLesson, logout } = useApp()

  return (
    <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-white/70 bg-white/90 px-4 backdrop-blur md:px-8">
      <div className="flex items-center gap-6">
        <Link to="/" className="font-display text-2xl text-slate-950">
          Learn<span className="text-cyan-700">Shark</span>
        </Link>
        <div className="hidden rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm text-slate-600 lg:block">
          Сейчас в фокусе: {nextLesson?.title || 'Первый урок'}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden text-right md:block">
          <p className="text-sm font-medium text-slate-900">{user?.name}</p>
          <p className="text-xs text-slate-500">{user?.email}</p>
        </div>
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-950 text-sm font-semibold text-white">
          {user?.name?.slice(0, 2).toUpperCase() || 'LS'}
        </div>
        <button onClick={logout} className="btn-outline">
          Выйти
        </button>
      </div>
    </header>
  )
}
