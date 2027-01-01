import { useRef } from 'react';
import { ArrowUpRight, Check, FileText, Layers, Pencil, X } from 'lucide-react';
import type { StockItem } from '../shared/types.ts';
import './OrderLines.css';
import { Product } from './Product.tsx';

interface OrderLinesProps {
  items: StockItem[];
  editing: string | null;
  onEditingChange: (id: string | null) => void;
  onSave: (id: string, quantity: number, unit: string) => void;
}

const reasons = {
  customer_asked: 'Customer asked',
  running_low: 'Running low',
  out_of_stock: 'Out of stock',
};

export function OrderLines({ items, editing, onEditingChange, onSave }: OrderLinesProps) {
  const table = useRef<HTMLTableElement>(null);

  // A changed quantity can move this row or remove it from the missing-only filter.
  function finish(id: string) {
    onEditingChange(null);
    requestAnimationFrame(() => {
      const buttons = table.current?.querySelectorAll<HTMLButtonElement>('button[data-line]');
      const opener = Array.from(buttons ?? []).find((button) => button.dataset.line === id);
      (opener ?? buttons?.[0] ?? table.current)?.focus({ preventScroll: true });
    });
  }

  return (
    <table ref={table} className="order-lines" data-editing={!!editing} tabIndex={-1}>
      <caption className="sr-only">Order quantities by item, most requested first</caption>
      <colgroup>
        <col className="order-lines__name" />
        <col />
        <col />
        <col className="order-lines__action" />
      </colgroup>
      <thead>
        <tr>
          <th scope="col">
            <span>
              <FileText /> Item
            </span>
          </th>
          <th scope="col">
            <span>
              <Layers /> Unit
            </span>
          </th>
          <th scope="col">
            <span>
              <ArrowUpRight /> Qty
            </span>
          </th>
          <th scope="col">
            <span className="sr-only">Edit</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {items.map((item) => (
          <tr key={item.id} data-active={editing === item.id}>
            {editing === item.id ? (
              <td colSpan={4}>
                <form
                  className="order-lines__editor"
                  aria-label={`Edit order for ${item.name}`}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape') finish(item.id);
                  }}
                  onSubmit={(event) => {
                    event.preventDefault();
                    const data = new FormData(event.currentTarget);
                    const quantity = Number(data.get('quantity'));
                    if (!Number.isFinite(quantity) || quantity <= 0) return;
                    onSave(item.id, quantity, String(data.get('unit')).trim());
                    finish(item.id);
                  }}
                >
                  <div>
                    <div className="order-lines__field">
                      <span>
                        <FileText /> Item
                      </span>
                      <strong>{item.name}</strong>
                    </div>
                    <label className="order-lines__field">
                      <span>
                        <Layers /> Unit
                      </span>
                      <input name="unit" placeholder="kg, bags…" defaultValue={item.unit} />
                    </label>
                    <label className="order-lines__field">
                      <span>
                        <ArrowUpRight /> Qty
                      </span>
                      <input
                        name="quantity"
                        aria-label="Order quantity"
                        type="number"
                        min="0.001"
                        step="any"
                        required
                        autoFocus
                        defaultValue={item.quantity}
                        inputMode="decimal"
                      />
                    </label>
                    <div className="order-lines__buttons">
                      <button type="button" onClick={() => finish(item.id)}>
                        <X /> Cancel
                      </button>
                      <button type="submit">
                        <Check /> Save quantity
                      </button>
                    </div>
                  </div>
                </form>
              </td>
            ) : (
              <>
                <th scope="row">
                  <Product name={item.name} />
                  {item.name}
                  <small>
                    {item.asked_count}× · {reasons[item.reason]}
                  </small>
                </th>
                <td>{item.unit || '—'}</td>
                <td>{item.quantity && item.quantity > 0 ? item.quantity : <em>To confirm</em>}</td>
                <td>
                  <button
                    type="button"
                    className="order-lines__pencil"
                    disabled={!!editing}
                    aria-label={`Edit order for ${item.name}`}
                    data-line={item.id}
                    onClick={() => onEditingChange(item.id)}
                  >
                    <Pencil />
                  </button>
                </td>
              </>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
