import { LandlordSearch } from '../components/LandlordSearch'

export default function Home() {
  return (
    <main id="main" tabIndex={-1} className="flex-1 bg-surface-page px-6 sm:px-8 py-12 transition-colors duration-200">
      <div className="max-w-2xl mx-auto">
        {/* LandlordSearch renders the AboutTool accordion too: its items depend on the view */}
        <LandlordSearch />
      </div>
    </main>
  )
}
