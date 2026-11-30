import Hero from '../components/Hero'
import Features from '../components/Features'
import Categories from '../components/Categories'
import FeaturedProducts from '../components/FeaturedProducts'
import OurStory from '../components/OurStory'
import StoryAndNewsletter from '../components/StoryAndNewsletter'
import LittleMoments from '../components/LittleMoment'
import Reveal from '../components/Reveal'

const Home = () => {
  return (
    <div className='px-4 md:px-8 lg:px-16 xl:px-24 pb-10'>
      <Hero />
      <Reveal direction='up'><Features /></Reveal>
      <Reveal direction='up'><Categories /></Reveal>
      <Reveal direction='up'><FeaturedProducts /></Reveal>
      <Reveal direction='up'><LittleMoments /></Reveal>
      <OurStory />
    </div>
  )
}

export default Home
