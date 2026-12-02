import { useState } from 'react';
import { api, roleLabel, useLoad, when } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Notice, Status } from '../components/Status.jsx';

const EMPTY = { username: '', password: '', role: 'STOCK_USER' };

export default function Users() {
  const { user: me } = useAuth();
  const users = useLoad(api.users);
  const [form, setForm] = useState(EMPTY);
  const [msg, setMsg] = useState(null);
  const [saving, setSaving] = useState(false);

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const created = await api.createUser({ ...form, username: form.username.trim() });
      setMsg({ kind: 'ok', text: `Created ${created.username} as ${roleLabel(created.role)}.` });
      setForm(EMPTY);
      users.reload();
    } catch (err) {
      setMsg({ kind: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  }

  async function toggle(u) {
    setMsg(null);
    try {
      await api.setUserEnabled(u.id, !u.enabled);
      users.reload();
    } catch (err) {
      setMsg({ kind: 'error', text: err.message });
    }
  }

  const rows = users.data ?? [];

  return (
    <>
      <header className="page-head">
        <h1>Users</h1>
        <p className="sub">Admins can register products and manage users. Stock users record goods received and issued.</p>
      </header>

      <form className="panel form-grid" onSubmit={submit}>
        <h2>Add a user</h2>
        <label>Username
          <input required minLength={3} maxLength={50} pattern="[A-Za-z0-9._\-]+" autoComplete="off" value={form.username} onChange={set('username')} />
        </label>
        <label>Temporary password
          <input required type="password" minLength={8} maxLength={72} autoComplete="new-password" value={form.password} onChange={set('password')} />
        </label>
        <label>Role
          <select value={form.role} onChange={set('role')}>
            <option value="STOCK_USER">Stock user</option>
            <option value="ADMIN">Admin</option>
          </select>
        </label>
        <div className="wide actions">
          <button className="primary" disabled={saving}>{saving ? 'Adding…' : 'Add user'}</button>
          <Notice kind={msg?.kind}>{msg?.text}</Notice>
        </div>
      </form>

      <Status loading={users.loading} error={users.error} empty={rows.length === 0 && 'No users yet.'}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Username</th><th>Role</th><th>Status</th><th>Created</th><th /></tr>
            </thead>
            <tbody>
              {rows.map((u) => (
                <tr key={u.id}>
                  <td>{u.username}{u.username === me.username && <span className="muted"> (you)</span>}</td>
                  <td>{roleLabel(u.role)}</td>
                  <td>{u.enabled ? 'Active' : <span className="tag low">Disabled</span>}</td>
                  <td>{when(u.createdAt)}</td>
                  <td className="r">
                    <button className="ghost" disabled={u.username === me.username} onClick={() => toggle(u)}>
                      {u.enabled ? 'Disable' : 'Enable'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Status>
    </>
  );
}
