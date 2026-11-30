import { useEffect } from 'react'
import AOS from 'aos'

// Scroll reveal powered by AOS. direction: 'up' | 'left' | 'right' | 'zoom'; delay in ms.
const effects = { up: 'fade-up', left: 'fade-right', right: 'fade-left', zoom: 'zoom-in' }

const Reveal = ({ children, direction = 'up', delay = 0, className = '' }) => {
  // Content that loads later (products from the API) needs AOS to re-measure the page
  useEffect(() => { AOS.refresh() }, [])
  return (
    <div data-aos={effects[direction] || 'fade-up'} data-aos-delay={delay} className={className}>
      {children}
    </div>
  )
}

export default Reveal
