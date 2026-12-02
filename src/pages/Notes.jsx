import { useState } from 'react';
import { api, money, num, useLoad, when } from '../api.js';
import { Notice, Status } from '../components/Status.jsx';

// One page component drives both documents: GRN (stock in) and GIN (stock out).
const CONFIG = {
  grn: {
    title: 'Receive goods',
    intro: 'Record a Goods Received Note. Quantities are added to stock.',
    list: api.grns,
    create: api.createGrn,
    party: { field: 'supplier', label: 'Supplier' },
    note: { field: 'notes', label: 'Notes' },
    number: 'grnNumber',
    partyOf: (n) => n.supplier,
    submit: 'Receive goods',
    emptyList: 'No goods received yet.',
    cost: true,
  },
  gin: {
    title: 'Issue goods',
    intro: 'Record a Goods Issue Note. Quantities are taken out of stock.',
    list: api.gins,
    create: api.createGin,
    party: { field: 'recipient', label: 'Recipient' },
    note: { field: 'reason', label: 'Reason' },
    number: 'ginNumber',
    partyOf: (n) => n.recipient,
    submit: 'Issue goods',
    emptyList: 'No goods issued yet.',
    cost: false,
  },
};

const blankLine = () => ({ productId: '', quantity: '', unitCost: '' });

export default function Notes({ kind }) {
  const cfg = CONFIG[kind];
  const products = useLoad(api.products);
  const notes = useLoad(cfg.list, [kind]);
  const [party, setParty] = useState('');
  const [note, setNote] = useState('');
  const [lines, setLines] = useState([blankLine()]);
  const [msg, setMsg] = useState(null);
  const [saving, setSaving] = useState(false);

  const byId = Object.fromEntries((products.data ?? []).map((p) => [String(p.id), p]));
  const setLine = (i, field, value) =>
    setLines(lines.map((l, idx) => (idx === i ? { ...l, [field]: value } : l)));

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const body = {
        [cfg.party.field]: party.trim(),
        [cfg.note.field]: note.trim() || null,
        items: lines.map((l) => ({
          productId: Number(l.productId),
          quantity: Number(l.quantity),
          ...(cfg.cost ? { unitCost: Number(l.unitCost) } : {}),
        })),
      };
      const saved = await cfg.create(body);
      setMsg({ kind: 'ok', text: `Saved ${saved[cfg.number]}. Stock updated.` });
      setParty('');
      setNote('');
      setLines([blankLine()]);
      notes.reload();
      products.reload();
    } catch (err) {
      setMsg({ kind: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  }

  const history = [...(notes.data ?? [])].reverse();

  return (
    <>
      <header className="page-head">
        <h1>{cfg.title}</h1>
        <p className="sub">{cfg.intro}</p>
      </header>

      <form className="panel" onSubmit={submit}>
        <div className="form-grid">
          <label>{cfg.party.label}<input required maxLength={200} value={party} onChange={(e) => setParty(e.target.value)} /></label>
          <label>{cfg.note.label}<input maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} /></label>
        </div>

        <h2>Items</h2>
        <Status loading={products.loading} error={products.error}>
          <div className="lines">
            {lines.map((l, i) => {
              const p = byId[l.productId];
              return (
                <div className={cfg.cost ? 'line with-cost' : 'line'} key={i}>
                  <label>Product
                    <select required value={l.productId} onChange={(e) => setLine(i, 'productId', e.target.value)}>
                      <option value="">Choose a product</option>
                      {(products.data ?? []).map((pr) => (
                        <option key={pr.id} value={pr.id}>{pr.name} ({pr.sku}) · {num(pr.quantityOnHand)} on hand</option>
                      ))}
                    </select>
                  </label>
                  <label>Quantity
                    <input required type="number" min="1" step="1" max={kind === 'gin' && p ? p.quantityOnHand : undefined}
                      value={l.quantity} onChange={(e) => setLine(i, 'quantity', e.target.value)} />
                  </label>
                  {cfg.cost && (
                    <label>Unit cost
                      <input required type="number" min="0" step="0.01" value={l.unitCost} onChange={(e) => setLine(i, 'unitCost', e.target.value)} />
                    </label>
                  )}
                  <button type="button" className="ghost" disabled={lines.length === 1}
                    onClick={() => setLines(lines.filter((_, idx) => idx !== i))}>Remove</button>
                </div>
              );
            })}
          </div>
        </Status>

        <div className="actions">
          <button type="button" className="ghost" onClick={() => setLines([...lines, blankLine()])}>Add item</button>
          <button className="primary" disabled={saving}>{saving ? 'Saving…' : cfg.submit}</button>
          <Notice kind={msg?.kind}>{msg?.text}</Notice>
        </div>
      </form>

      <h2 className="section-title">History</h2>
      <Status loading={notes.loading} error={notes.error} empty={history.length === 0 && cfg.emptyList}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Number</th><th>{cfg.party.label}</th><th>Items</th>
                {cfg.cost && <th className="r">Total</th>}
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {history.map((n) => (
                <tr key={n.id}>
                  <td>{n[cfg.number]}</td>
                  <td>{cfg.partyOf(n)}</td>
                  <td>{n.items.map((i) => `${i.quantity} × ${i.productName}`).join(', ')}</td>
                  {cfg.cost && <td className="r num">{money(n.totalCost)}</td>}
                  <td>{when(n.receivedAt || n.issuedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Status>
    </>
  );
}
