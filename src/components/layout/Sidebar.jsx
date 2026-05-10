import { NavLink } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import { ProgressBar } from '../ui'

const navItems = [
  { to: '/', label: 'Главное меню', icon: 'GM', exact: true },
  { to: '/my-lessons', label: 'Мои уроки', icon: 'MU' },
  { to: '/cabinet', label: 'Кабинет', icon: 'KB' },
]

export default function Sidebar() {
  const { user, stats, course, nextLesson } = useApp()

  return (
    <aside className="hidden w-[300px] shrink-0 border-r border-white/70 bg-white/82 p-6 backdrop-blur xl:block">
      <div className="rounded-[28px] border border-slate-200 bg-slate-50 p-5">
        <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Пользователь</p>
        <div className="mt-4 flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-3xl bg-slate-950 text-sm font-semibold text-white">
            {user?.name?.slice(0, 2).toUpperCase() || 'US'}
          </div>
          <div className="min-w-0">
            <p className="truncate text-base font-semibold text-slate-950">{user?.name}</p>
            <p className="truncate text-sm text-slate-500">{user?.email}</p>
          </div>
        </div>
      </div>

      <NavSection label="Разделы" items={navItems} />

      <div className="mt-8 rounded-[28px] bg-slate-950 p-5 text-white">
        <p className="text-xs uppercase tracking-[0.24em] text-cyan-300">Сводка</p>
        <div className="mt-4 grid gap-3 text-sm text-slate-300">
          <div className="flex items-center justify-between">
            <span>Курсов</span>
            <span>{course?.tracks?.length ?? 0}</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Уроков завершено</span>
            <span>{stats?.completedLessons ?? 0}</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Тестов завершено</span>
            <span>{stats?.quizAttempts ?? 0}</span>
          </div>
        </div>

        <div className="mt-5 rounded-[22px] bg-white/8 p-4">
          <div className="flex items-center justify-between text-sm text-slate-200">
            <span>Общий прогресс</span>
            <span>{stats?.progressPercent ?? 0}%</span>
          </div>
          <ProgressBar value={stats?.progressPercent ?? 0} className="mt-3" />
          <p className="mt-3 text-xs leading-6 text-slate-300">
            Следующий урок: {nextLesson?.title || 'готов к выбору нового трека'}
          </p>
        </div>
      </div>
    </aside>
  )
}

function NavSection({ label, items }) {
  return (
    <div className="mt-8">
      <p className="px-1 text-[11px] font-bold uppercase tracking-[0.24em] text-slate-400">{label}</p>
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.exact}
          className={({ isActive }) =>
            `mt-2 flex items-center gap-3 rounded-2xl px-4 py-3 text-sm transition-colors ${
              isActive ? 'bg-cyan-50 text-cyan-900 font-medium' : 'text-slate-700 hover:bg-slate-50'
            }`
          }
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-2xl bg-white text-[11px] font-semibold text-slate-700 shadow-sm">
            {item.icon}
          </span>
          <span>{item.label}</span>
        </NavLink>
      ))}
    </div>
  )
}
