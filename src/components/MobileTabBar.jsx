import { NavLink } from 'react-router-dom'
import { useCart } from '../context/CartContext'

const tabs = [
  { to: '/', label: 'Home', icon: 'fa-house', end: true },
  { to: '/shop', label: 'Shop', icon: 'fa-bag-shopping' },
  { to: '/cart', label: 'Cart', icon: 'fa-cart-shopping', badge: true },
  { to: '/track', label: 'Track', icon: 'fa-truck-fast' },
]

// Floating, translucent "liquid glass" dock (iOS style)
const MobileTabBar = () => {
  const { count } = useCart()

  return (
    <nav
      aria-label='Main'
      className='md:hidden fixed inset-x-0 bottom-0 z-50 flex justify-center px-5 pointer-events-none'
      style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
    >
      <div
        className='pointer-events-auto relative flex w-full max-w-sm items-center justify-between gap-1 rounded-full p-1.5
                   bg-white/55 border border-white/70 backdrop-blur-2xl backdrop-saturate-200
                   shadow-[0_8px_32px_rgba(0,0,0,0.14),inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(255,255,255,0.35)]'
        style={{ WebkitBackdropFilter: 'blur(24px) saturate(180%)' }}
      >
        {tabs.map(({ to, label, icon, end, badge }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full py-2 text-[10px] font-semibold
               transition-all duration-300 active:scale-90
               ${isActive
                 ? 'text-primary bg-white/80 shadow-[0_2px_10px_rgba(0,0,0,0.10),inset_0_1px_0_rgba(255,255,255,1)]'
                 : 'text-gray-700'}`
            }
          >
            <span className='relative'>
              <i className={`fa-solid ${icon} text-[19px]`}></i>
              {badge && count > 0 && (
                <span className='absolute -top-1.5 -right-2.5 min-w-4 h-4 px-1 rounded-full bg-amber-400 text-white text-[9px] font-bold flex items-center justify-center ring-2 ring-white/80'>
                  {count}
                </span>
              )}
            </span>
            {label}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

export default MobileTabBar
