import { useState } from 'react';
import { api, money, num, useLoad } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Notice, Status } from '../components/Status.jsx';

const EMPTY = { sku: '', name: '', description: '', unitPrice: '', reorderLevel: '' };

export default function Products() {
  const { user } = useAuth();
  const isAdmin = user.role === 'ADMIN';
  const products = useLoad(api.products);
  const [form, setForm] = useState(EMPTY);
  const [msg, setMsg] = useState(null);
  const [saving, setSaving] = useState(false);

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const created = await api.createProduct({
        sku: form.sku.trim(),
        name: form.name.trim(),
        description: form.description.trim() || null,
        unitPrice: Number(form.unitPrice),
        reorderLevel: form.reorderLevel === '' ? null : Number(form.reorderLevel),
      });
      setMsg({ kind: 'ok', text: `Registered ${created.name} (${created.sku}).` });
      setForm(EMPTY);
      products.reload();
    } catch (err) {
      setMsg({ kind: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  }

  const rows = products.data ?? [];

  return (
    <>
      <header className="page-head"><h1>Products</h1></header>

      {isAdmin ? (
      <form className="panel form-grid" onSubmit={submit}>
        <h2>Register a product</h2>
        <label>SKU<input required maxLength={64} value={form.sku} onChange={set('sku')} /></label>
        <label>Name<input required maxLength={200} value={form.name} onChange={set('name')} /></label>
        <label>Selling price<input required type="number" min="0" step="0.01" value={form.unitPrice} onChange={set('unitPrice')} /></label>
        <label>Reorder level<input type="number" min="0" step="1" placeholder="0" value={form.reorderLevel} onChange={set('reorderLevel')} /></label>
        <label className="wide">Description<input maxLength={1000} value={form.description} onChange={set('description')} /></label>
        <div className="wide actions">
          <button className="primary" disabled={saving}>{saving ? 'Registering…' : 'Register product'}</button>
          <Notice kind={msg?.kind}>{msg?.text}</Notice>
        </div>
      </form>
      ) : (
        <p className="sub">Only admins can register products. You can view the list below.</p>
      )}

      <Status loading={products.loading} error={products.error} empty={rows.length === 0 && 'No products registered yet.'}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>SKU</th><th>Name</th><th className="r">Price</th><th className="r">On hand</th></tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td>{p.sku}</td>
                  <td>{p.name}</td>
                  <td className="r num">{money(p.unitPrice)}</td>
                  <td className="r num">{num(p.quantityOnHand)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Status>
    </>
  );
}
