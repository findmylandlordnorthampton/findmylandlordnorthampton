import { TopOwnersChart } from '../../components/TopOwnersChart'

export default function TopOwnersPage() {
  return (
    <main id="main" tabIndex={-1} className="flex-1 bg-surface-page px-6 sm:px-8 py-12 transition-colors duration-200">
      <div className="max-w-3xl mx-auto">
        <h1 className="font-heading text-3xl font-bold italic mb-4 text-ink-accent">
          Who are the biggest landlords in Northampton?
        </h1>
        <TopOwnersChart />
      </div>
    </main>
  )
}
