import { useState } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronRight,
  CirclePlus,
  ListPlus,
  Minus,
  PackageOpen,
  Plus,
  Search,
  ShoppingBasket,
  Trash2,
  X,
} from 'lucide-react';
import { KIRANA_CATALOG, KIRANA_CATEGORIES } from '../shared/kiranaCatalog.ts';
import type { StockItem, StockList } from '../shared/types.ts';
import { Product } from './Product.tsx';
import { Sheet } from './ShopUI.tsx';

const reasons = {
  customer_asked: 'Customer asked',
  running_low: 'Running low',
  out_of_stock: 'Out of stock',
};

function Catalog({
  items,
  add,
  close,
}: {
  items: StockItem[];
  add: (name: string, unit: string) => void;
  close: () => void;
}) {
  const [query, setQuery] = useState('');
  const [category, choose] = useState('');
  const [feedback, setFeedback] = useState('');
  const search = query.trim().toLowerCase();
  const products = KIRANA_CATALOG.filter(
    (row) =>
      (!category || category === row.category) &&
      [row.name, ...row.aliases].some((alias) => alias.toLowerCase().includes(search)),
  );
  const counts = new Map(items.map((item) => [item.name.toLowerCase(), item.asked_count]));
  return (
    <Sheet title="Kirana catalog" close={close}>
      <div className="mm-catalog">
        <label className="mm-query">
          <Search />
          <input
            autoFocus
            placeholder="Find an item or local name"
            aria-label="Search catalog"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button type="button" aria-label="Clear search" onClick={() => setQuery('')}>
              <X />
            </button>
          )}
        </label>
        <div className="mm-cats" aria-label="Product categories">
          {['', ...KIRANA_CATEGORIES].map((cat) => (
            <button
              key={cat}
              aria-pressed={cat === category}
              onClick={() => {
                choose(cat);
                setFeedback('');
              }}
            >
              {cat || 'All items'}
            </button>
          ))}
        </div>
        <div className="mm-products" key={category + search}>
          {!products.length && (
            <div className="mm-empty">
              <Search />
              <h3>No matching items</h3>
              <button
                className="mm-link"
                onClick={() => {
                  choose('');
                  setQuery('');
                }}
              >
                Show full catalog
              </button>
            </div>
          )}
          {products.map((row) => {
            const count = counts.get(row.name.toLowerCase());
            return (
              <button
                className="mm-catalog-row"
                key={row.name}
                onClick={() => {
                  add(row.name, row.defaultUnit);
                  setFeedback(count ? `${row.name} · requested ${count + 1} times` : `${row.name} added`);
                }}
                aria-label={count ? `Another request for ${row.name}` : `Add ${row.name}`}
              >
                <Product name={row.name} />
                <span>
                  <b>{row.name}</b>
                  <small>
                    {row.defaultUnit}
                    {count ? ` · ${count}× requested` : ''}
                  </small>
                </span>
                {count ? (
                  <span className="mm-added">
                    <Check /> Added
                  </span>
                ) : (
                  <Plus />
                )}
              </button>
            );
          })}
        </div>
        <footer>
          <span role="status">{feedback || `${products.length} products`}</span>
          <button className="mm-solid" onClick={close}>
            Done
          </button>
        </footer>
      </div>
    </Sheet>
  );
}

interface DeskProps {
  lists: StockList[];
  active: StockList;
  locked: boolean;
  switchList: (id: string) => void;
  create: (name: string) => void;
  drop: () => void;
  add: (name: string, unit: string, quantity?: number) => void;
  adjust: (id: string, delta: number) => void;
  remove: (id: string) => void;
  review: () => void;
}

export function StockDesk({
  lists,
  active,
  locked,
  switchList,
  create,
  drop,
  add,
  adjust,
  remove,
  review,
}: DeskProps) {
  const [panel, setPanel] = useState<'catalog' | 'manual' | 'lists' | 'new' | 'delete' | null>(null);
  const [filter, setFilter] = useState('');
  const close = () => setPanel(null);
  const { items } = active;
  const filtered =
    items.length < 6
      ? items
      : items.filter((row) => row.name.toLowerCase().includes(filter.trim().toLowerCase()));
  return (
    <section className="mm-stock">
      <div className="mm-stock-head">
        <button
          className="mm-list-title"
          disabled={locked}
          onClick={() => setPanel('lists')}
          aria-label={`Switch list, ${active.name}`}
        >
          <span>{active.name}</span>
          <ChevronDown size={20} />
        </button>
        <span className="mm-count">{items.length}</span>
        <button
          disabled={locked}
          className="mm-icon"
          aria-label="New list"
          title="New list"
          onClick={() => setPanel('new')}
        >
          <ListPlus />
        </button>
      </div>
      <div className="mm-tools">
        <button disabled={locked} onClick={() => setPanel('catalog')}>
          <ShoppingBasket />
          Browse catalog
        </button>
        <button disabled={locked} onClick={() => setPanel('manual')}>
          <CirclePlus />
          Add item
        </button>
      </div>
      {items.length >= 6 && (
        <label className="mm-query">
          <Search />
          <input
            placeholder="Search this list"
            aria-label="Search this list"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
          {filter && (
            <button onClick={() => setFilter('')} aria-label="Clear filter">
              <X />
            </button>
          )}
        </label>
      )}
      {!items.length ? (
        <div className="mm-empty">
          <PackageOpen />
          <h3>What needs restocking?</h3>
          <p>Speak an item, browse the catalog or add a note by hand.</p>
        </div>
      ) : !filtered.length ? (
        <div className="mm-empty">
          <h3>No matching items</h3>
          <button className="mm-link" onClick={() => setFilter('')}>
            Clear filter
          </button>
        </div>
      ) : (
        <ul className="mm-items">
          {filtered.map((item) => (
            <li key={item.id}>
              <Product name={item.name} />
              <div className="mm-item-title">
                <b>{item.name}</b>
                <small>
                  <i data-reason={item.reason} />
                  {reasons[item.reason]}
                  {item.asked_count > 1 && <> · {item.asked_count}×</>}
                </small>
              </div>
              <div className="mm-step">
                <button
                  aria-label={`Decrease ${item.name} quantity`}
                  disabled={locked || !item.quantity || item.quantity <= 1}
                  onClick={() => adjust(item.id, -1)}
                >
                  <Minus />
                </button>
                <span>
                  {item.quantity ?? '–'}
                  <small>{item.unit || 'qty'}</small>
                </span>
                <button
                  aria-label={`Increase ${item.name} quantity`}
                  disabled={locked}
                  onClick={() => adjust(item.id, 1)}
                >
                  <Plus />
                </button>
              </div>
              <button
                className="mm-remove"
                disabled={locked}
                aria-label={`Remove ${item.name}`}
                onClick={() => {
                  remove(item.id);
                  if (items.length <= 6) setFilter('');
                }}
              >
                <X />
              </button>
            </li>
          ))}
        </ul>
      )}
      {items.length > 0 && (
        <button className="mm-solid mm-wide" disabled={locked} onClick={review}>
          Review order <span>· {items.length}</span>
          <ArrowUpRight />
        </button>
      )}
      {panel === 'catalog' && (
        <Catalog
          items={items}
          add={(name, unit) => {
            setFilter('');
            add(name, unit);
          }}
          close={close}
        />
      )}
      {panel === 'manual' && (
        <Sheet title="Add an item" close={close}>
          <form
            className="mm-fields"
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              const name = String(data.get('item')).trim();
              if (!name) return;
              add(name, String(data.get('unit')), Number(data.get('quantity')) || undefined);
              setFilter('');
              close();
            }}
          >
            <label>
              Item name
              <input
                autoFocus
                name="item"
                required
                maxLength={100}
                pattern=".*\S.*"
                placeholder="e.g. Toor Dal"
              />
            </label>
            <div className="mm-pair">
              <label>
                Quantity
                <input
                  name="quantity"
                  type="number"
                  inputMode="decimal"
                  min="0.001"
                  step="any"
                  placeholder="Optional"
                />
              </label>
              <label>
                Unit
                <select name="unit">
                  {['packet', 'kg', 'litre', 'bori', 'peti', 'dozen', 'g', 'bottle', 'piece', 'box'].map(
                    (unit) => (
                      <option key={unit}>{unit}</option>
                    ),
                  )}
                </select>
              </label>
            </div>
            <p className="mm-muted">Saved to {active.name}. Manual entry also works offline.</p>
            <button className="mm-solid" type="submit">
              Add to list <Plus />
            </button>
          </form>
        </Sheet>
      )}
      {panel === 'lists' && (
        <Sheet title="Stock lists" close={close}>
          <div className="mm-list-menu">
            {lists.map((list) => (
              <button
                key={list.id}
                aria-pressed={list.id === active.id}
                onClick={() => {
                  switchList(list.id);
                  setFilter('');
                  close();
                }}
              >
                <span>{list.name}</span>
                <small>{list.items.length}</small>
                {list.id === active.id ? <Check /> : <ChevronRight />}
              </button>
            ))}
          </div>
          <button className="mm-solid mm-wide" onClick={() => setPanel('new')}>
            <Plus />
            New list
          </button>
          {active.id !== 'list-today' && lists.length > 1 && (
            <button className="mm-link mm-danger mm-wide" onClick={() => setPanel('delete')}>
              <Trash2 />
              Delete current list
            </button>
          )}
        </Sheet>
      )}
      {panel === 'new' && (
        <Sheet title="New stock list" close={close}>
          <form
            className="mm-fields"
            onSubmit={(event) => {
              event.preventDefault();
              const name = String(new FormData(event.currentTarget).get('name')).trim();
              if (name) {
                create(name);
                setFilter('');
                close();
              }
            }}
          >
            <label>
              List name
              <input
                name="name"
                required
                autoFocus
                maxLength={64}
                pattern=".*\S.*"
                placeholder="e.g. Bakery order"
              />
            </label>
            <button className="mm-solid" type="submit">
              Create list
            </button>
          </form>
        </Sheet>
      )}
      {panel === 'delete' && (
        <Sheet title="Delete this list?" close={close}>
          <p>
            This removes “{active.name}” and all {items.length} items in it.
          </p>
          <div className="mm-pair">
            <button className="mm-soft" onClick={close}>
              Cancel
            </button>
            <button
              className="mm-solid mm-delete"
              onClick={() => {
                drop();
                setFilter('');
                close();
              }}
            >
              Delete list
            </button>
          </div>
        </Sheet>
      )}
    </section>
  );
}
