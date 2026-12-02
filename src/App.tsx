import { useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { Navbar } from './components/layout/Navbar'
import { Footer } from './components/layout/Footer'
import { ScrollProgress } from './components/layout/ScrollProgress'
import { HeroSection } from './components/sections/HeroSection'
import { BiologyUniverseSection } from './components/sections/BiologyUniverseSection'
import { CellExplorerSection } from './components/sections/CellExplorerSection'
import { DNAInteractiveSection } from './components/sections/DNAInteractiveSection'
import { HumanBodySection } from './components/sections/HumanBodySection'
import { MicroorganismSection } from './components/sections/MicroorganismSection'
import { EvolutionSection } from './components/sections/EvolutionSection'
import { EcosystemSection } from './components/sections/EcosystemSection'
import { KnowledgeCardsSection } from './components/sections/KnowledgeCardsSection'
import { useUIStore } from './store/uiStore'
import { useQualityStore } from './store/qualityStore'
import { GamificationLayout } from './gamification/App'
import { Dashboard } from './gamification/pages/Dashboard'
import { Tasks } from './gamification/pages/Tasks'
import { Profile } from './gamification/pages/Profile'
import { Settings } from './gamification/pages/Settings'
import { NotFound } from './gamification/components/NotFound'
import { Login } from './gamification/pages/Login'
import { Register } from './gamification/pages/Register'
import { AuthProvider } from './gamification/context/AuthContext'
import { ProtectedRoute } from './gamification/components/ProtectedRoute'
import { AdminDashboard } from './gamification/pages/AdminDashboard'
import { AdminUsers } from './gamification/pages/AdminUsers'
import { AdminAssignments } from './gamification/pages/AdminAssignments'
import { AdminScenarios } from './gamification/pages/AdminScenarios'
import { AdminAnalytics } from './gamification/pages/AdminAnalytics'
import { AdminReports } from './gamification/pages/AdminReports'
import { GroceryGame } from './gamification/pages/games/GroceryGame'
import { WatchGame } from './gamification/pages/games/WatchGame'
import { SessionResults } from './gamification/pages/games/SessionResults'

function DeepSeekLanding() {
  const { setMounted } = useUIStore()
  const { autoDetect } = useQualityStore()

  useEffect(() => {
    setMounted(true)
    autoDetect()
  }, [setMounted, autoDetect])

  return (
    <div className="min-h-screen" style={{ background: 'var(--color-background)', color: 'var(--color-text)' }}>
      <ScrollProgress />
      <Navbar />
      <main id="main-content">
        <HeroSection />
        <BiologyUniverseSection />
        <CellExplorerSection />
        <DNAInteractiveSection />
        <HumanBodySection />
        <MicroorganismSection />
        <EvolutionSection />
        <EcosystemSection />
        <KnowledgeCardsSection />
      </main>
      <Footer />
    </div>
  )
}

function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<DeepSeekLanding />} />
        <Route path="/gamification/login" element={<Login />} />
        <Route path="/gamification/register" element={<Register />} />
        <Route path="/gamification" element={<GamificationLayout />}>
          <Route index element={<Navigate to="/gamification/dashboard" replace />} />
          <Route element={<ProtectedRoute />}>
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="tasks" element={<Tasks />} />
            <Route path="profile" element={<Profile />} />
            <Route path="settings" element={<Settings />} />
            {/* Admin routes */}
            <Route path="admin" element={<AdminDashboard />} />
            <Route path="admin/users" element={<AdminUsers />} />
            <Route path="admin/assignments" element={<AdminAssignments />} />
            <Route path="admin/scenarios" element={<AdminScenarios />} />
            <Route path="admin/analytics" element={<AdminAnalytics />} />
            <Route path="admin/reports" element={<AdminReports />} />
            {/* Game routes */}
            <Route path="games/grocery" element={<GroceryGame />} />
            <Route path="games/watch" element={<WatchGame />} />
            <Route path="results/:sessionId" element={<SessionResults />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </AuthProvider>
  )
}

export default App