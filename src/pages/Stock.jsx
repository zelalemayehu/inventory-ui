import { useState } from 'react';
import { api, money, num, useLoad, when } from '../api.js';
import { Status } from '../components/Status.jsx';

export default function Stock() {
  const stocks = useLoad(api.stocks);
  const [selected, setSelected] = useState(null);
  const moves = useLoad(
    () => (selected ? api.movements(selected.productId) : Promise.resolve([])),
    [selected?.productId],
  );

  const rows = stocks.data ?? [];
  const max = Math.max(1, ...rows.map((r) => r.quantityOnHand));
  const totalValue = rows.reduce((sum, r) => sum + Number(r.stockValue), 0);
  const lowCount = rows.filter((r) => r.lowStock).length;

  return (
    <>
      <header className="page-head">
        <h1>Stock on hand</h1>
        {rows.length > 0 && (
          <p className="sub">
            {num(rows.length)} products worth {money(totalValue)}
            {lowCount > 0 && <strong className="warn"> · {lowCount} at or below reorder level</strong>}
          </p>
        )}
      </header>

      <Status loading={stocks.loading} error={stocks.error} empty={rows.length === 0 && 'No products yet. Register one under Products.'}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th className="level-col">Level</th>
                <th className="r">On hand</th>
                <th className="r">Reorder at</th>
                <th className="r">Avg cost</th>
                <th className="r">Value</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.stockId}
                  className={selected?.productId === r.productId ? "stock-row selected" : "stock-row"}
                  onClick={() => setSelected(r)}
                >
                  <td>
                    <button className="link" onClick={() => setSelected(r)}>{r.productName}</button>
                    <span className="muted"> {r.sku}</span>
                  </td>
                  <td className="level-col">
                    <div className="gauge" aria-hidden="true">
                      <span className={r.lowStock ? 'low' : ''} style={{ width: `${Math.max(3, (r.quantityOnHand / max) * 100)}%` }} />
                    </div>
                  </td>
                  <td className="r num">{num(r.quantityOnHand)}{r.lowStock && <span className="tag low">Low</span>}</td>
                  <td className="r num">{num(r.reorderLevel)}</td>
                  <td className="r num">{money(r.averageCost)}</td>
                  <td className="r num">{money(r.stockValue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Status>

      {selected && (
        <section className="panel">
          <h2>Movements for {selected.productName}</h2>
          <Status loading={moves.loading} error={moves.error} empty={(moves.data ?? []).length === 0 && 'No goods received or issued yet.'}>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>When</th>
                    <th>Document</th>
                    <th className="r">Change</th>
                    <th className="r">Balance</th>
                    <th className="r">Unit cost</th>
                  </tr>
                </thead>
                <tbody>
                  {(moves.data ?? []).map((m) => (
                    <tr key={m.id}>
                      <td>{when(m.createdAt)}</td>
                      <td>{m.grnNumber || m.ginNumber}</td>
                      <td className={`r num ${m.type === 'IN' ? 'in' : 'out'}`}>
                        {m.type === 'IN' ? '+' : '−'}{num(m.quantity)}
                      </td>
                      <td className="r num">{num(m.balanceAfter)}</td>
                      <td className="r num">{money(m.unitCost)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Status>
        </section>
      )}
    </>
  );
}
