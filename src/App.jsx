import { useState } from 'react';
import { roleLabel } from './api.js';
import { useAuth } from './auth.jsx';
import Login from './pages/Login.jsx';
import Stock from './pages/Stock.jsx';
import Products from './pages/Products.jsx';
import Notes from './pages/Notes.jsx';
import Users from './pages/Users.jsx';

const PAGES = [
  { id: 'stock', label: 'Stock', render: () => <Stock /> },
  { id: 'products', label: 'Products', render: () => <Products /> },
  { id: 'grn', label: 'Receive goods', render: () => <Notes kind="grn" /> },
  { id: 'gin', label: 'Issue goods', render: () => <Notes kind="gin" /> },
  { id: 'users', label: 'Users', roles: ['ADMIN'], render: () => <Users /> },
];

export default function App() {
  const { user, logout } = useAuth();
  const [page, setPage] = useState('stock');

  if (!user) return <Login />;

  const visible = PAGES.filter((p) => !p.roles || p.roles.includes(user.role));
  const current = visible.find((p) => p.id === page) ?? visible[0];

  return (
    <div className="shell">
      <nav className="rail" aria-label="Main">
        <div className="brand">Stockroom</div>
        {visible.map((p) => (
          <button
            key={p.id}
            className={p.id === current.id ? 'nav active' : 'nav'}
            aria-current={p.id === current.id ? 'page' : undefined}
            onClick={() => setPage(p.id)}
          >
            {p.label}
          </button>
        ))}
        <div className="rail-user">
          <strong>{user.username}</strong>
          <span>{roleLabel(user.role)}</span>
          <button className="nav" onClick={logout}>Sign out</button>
        </div>
      </nav>
      <main>{current.render()}</main>
    </div>
  );
}
