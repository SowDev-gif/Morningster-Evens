import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import Guard from './components/Guard';
import Home from './pages/Home';
import Events from './pages/Events';
import EventDetail from './pages/EventDetail';
import HowItWorks from './pages/HowItWorks';
import Organize from './pages/Organize';
import Login from './pages/Login';
import OrderPage from './pages/OrderPage';
import Account from './pages/Account';
import Dashboard from './pages/organizer/Dashboard';
import EventEditor from './pages/organizer/EventEditor';
import TicketEditor from './pages/organizer/TicketEditor';
import Scanner from './pages/organizer/Scanner';
import Admin from './pages/admin/Admin';
import NotFound from './pages/NotFound';

const ORG = ['ORGANISATEUR', 'ADMIN'];

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="events" element={<Events />} />
        <Route path="events/:id" element={<EventDetail />} />
        <Route path="how-it-works" element={<HowItWorks />} />
        <Route path="organize" element={<Organize />} />
        <Route path="login" element={<Login />} />
        <Route path="orders/:reference" element={<Guard><OrderPage /></Guard>} />
        <Route path="account" element={<Guard><Account /></Guard>} />
        <Route path="organizer" element={<Guard roles={ORG}><Dashboard /></Guard>} />
        <Route path="organizer/events/new" element={<Guard roles={ORG}><EventEditor /></Guard>} />
        <Route path="organizer/events/:id" element={<Guard roles={ORG}><EventEditor /></Guard>} />
        <Route path="organizer/events/:id/tickets/:typeId/design" element={<Guard roles={ORG}><TicketEditor /></Guard>} />
        <Route path="organizer/scan" element={<Guard roles={ORG}><Scanner /></Guard>} />
        <Route path="admin" element={<Guard roles={['ADMIN']}><Admin /></Guard>} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
