import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import AppLayout from './components/AppLayout'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Events from './pages/Events'
import EventForm from './pages/EventForm'
import EventManage from './pages/EventManage'
import LandingBuilder from './pages/LandingBuilder'
import FormBuilder from './pages/FormBuilder'
import Tickets from './pages/Tickets'
import Preview from './pages/Preview'
import Participants from './pages/Participants'
import PublicEvent from './pages/PublicEvent'
import TicketPage from './pages/TicketPage'
import Admin from './pages/Admin'
import NotFound from './pages/NotFound'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Organizer area (login required) */}
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/events" element={<Events />} />
            <Route path="/events/new" element={<EventForm />} />
            <Route path="/events/:id" element={<EventManage />} />
            <Route path="/events/:id/edit" element={<EventForm />} />
            <Route path="/events/:id/landing" element={<LandingBuilder />} />
            <Route path="/events/:id/form" element={<FormBuilder />} />
            <Route path="/events/:id/tickets" element={<Tickets />} />
            <Route path="/events/:id/participants" element={<Participants />} />
          </Route>

          {/* Full-page preview (login required, no app header) */}
          <Route path="/events/:id/preview" element={<Preview />} />

          {/* Public pages (no login) */}
          <Route path="/event/:slug" element={<PublicEvent />} />
          <Route path="/ticket/:registrationId" element={<TicketPage />} />

          {/* Platform admin */}
          <Route path="/admin" element={<Admin />} />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
