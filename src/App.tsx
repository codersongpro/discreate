import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';
import { DayPage } from './pages/DayPage';
import { Practice } from './pages/Practice';
import { Diagnostic } from './pages/Diagnostic';
import { Notes } from './pages/Notes';
import { Maker } from './pages/Maker';
import { Parent } from './pages/Parent';
import { Arcade, GamePlay } from './pages/Arcade';

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="day/:day" element={<DayPage />} />
          <Route path="practice/:day" element={<Practice />} />
          <Route path="diagnostic" element={<Diagnostic />} />
          <Route path="games" element={<Arcade />} />
          <Route path="games/:id" element={<GamePlay />} />
          <Route path="notes" element={<Notes />} />
          <Route path="maker" element={<Maker />} />
          <Route path="parent" element={<Parent />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
