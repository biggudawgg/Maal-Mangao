import { KIRANA_CATALOG } from '../shared/kiranaCatalog.ts';

const categories = new Map(KIRANA_CATALOG.map((row) => [row.name.toLowerCase(), row.category]));

// Small shelf illustrations keep the list legible even without a network.
export function Product({ name }: { name: string }) {
  const category = categories.get(name.toLowerCase()) || name;
  const kind = /oil|ghee/i.test(name)
    ? 'oil'
    : /milk|curd|dahi/i.test(name)
      ? 'milk'
      : /maggi|noodles/i.test(name)
        ? 'noodles'
        : /sugar|salt|rice/i.test(name)
          ? 'rice'
          : /tea|coffee/i.test(name)
            ? 'tea'
            : category;
  const [paper, pack, deep, light] = (
    {
      'Grains & Flours': ['#fff1dc', '#e7b162', '#a75e1c', '#ffeccd'],
      'Oils & Staples': ['#fff2d2', '#f4b431', '#93501c', '#ffe69c'],
      'Spices & Masala': ['#feece7', '#e7633e', '#8b261c', '#ffdf99'],
      'Snacks & Instant': ['#ffede1', '#e85237', '#992a21', '#ffdc84'],
      'Cleaning & Care': ['#e9f2ff', '#3e91dd', '#0b458f', '#9edbff'],
      'Fresh Counter': ['#e2f4dd', '#72b147', '#2e6e31', '#cde99f'],
      'Dairy & Drinks': ['#e0effc', '#83b9e5', '#2d609b', '#f7fcff'],
      'Pooja & Utility': ['#f0eaff', '#a17cd6', '#643a98', '#e6dafa'],
      'Dry Fruits': ['#f4e8da', '#b86837', '#803b18', '#ffdda7'],
      oil: ['#fff2cc', '#ffb514', '#8a5d10', '#ffe792'],
      milk: ['#e0f1ff', '#5f9edc', '#2e5f9d', '#add5f9'],
      tea: ['#e0f2df', '#279163', '#114c31', '#ffe7a0'],
      rice: ['#e9edff', '#fdfaf4', '#524e97', '#b2afe6'],
      noodles: ['#fff5c9', '#ffca22', '#cf4025', '#fff4a6'],
    } as Record<string, string[]>
  )[kind] || ['#edf3e4', '#7bb65a', '#285538', '#cde9a7'];
  return (
    <span className="mm-product" style={{ background: paper }} aria-hidden="true">
      <svg viewBox="0 0 40 40" fill="none">
        <ellipse cx="20" cy="36" rx="12" ry="1.8" fill={deep} opacity=".15" />
        <g transform="rotate(-9 20 20)">
          {kind === 'oil' || kind === 'Cleaning & Care' ? (
            <>
              <rect x="16" y="3" width="9" height="6" rx="1.5" fill={kind === 'oil' ? '#25824c' : deep} />
              <path
                d="M16 9h9v4l4 5v16q0 2-3 2H15q-3 0-3-2V18l4-5Z"
                fill={pack}
                stroke={deep}
                strokeWidth=".6"
              />
              <rect x="12" y="21" width="17" height="10" rx="1" fill="#ffffed" />
              <path d="M16 29q-2-7 9-7-1 8-9 7" fill="#549542" />
              <path d="M16 16l-2 3v12" stroke="white" strokeOpacity=".55" strokeWidth="1.7" />
            </>
          ) : kind === 'milk' || kind === 'Dairy & Drinks' ? (
            <>
              <path d="M10 13l6-8h16l-6 8Z" fill="#fff" />
              <path d="M16 5V2h16v3Z" fill={deep} />
              <path d="M26 13l6-8v25l-6 6Z" fill={deep} />
              <path d="M10 13h16v23H10Z" fill={pack} />
              <path d="M10 25q4-5 8 0t8 0v11H10Z" fill="#fff" />
              <circle cx="18" cy="19" r="3" fill={light} />
            </>
          ) : kind === 'Spices & Masala' || kind === 'tea' || kind === 'Dry Fruits' ? (
            <>
              <rect x="10" y="8" width="21" height="28" rx="4" fill={pack} />
              <rect x="10" y="4" width="21" height="6" rx="2" fill={deep} />
              <path d="M10 16h21v14H10Z" fill={light} />
              <path d="M16 27q-1-10 10-9-1 10-10 9" fill={deep} />
            </>
          ) : (
            <>
              <path
                d="M9 5h22l-1 4q4 11 0 21l1 5H9l1-5Q6 20 10 9Z"
                fill={pack}
                stroke={deep}
                strokeOpacity=".28"
                strokeWidth=".7"
              />
              <path d="M9 7h22M9 33h22" stroke={deep} strokeWidth="2.4" />
              <path
                d="M12 11q-3 9 0 17"
                stroke="#fff"
                strokeOpacity=".45"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path
                d="M28 11q3 9 0 17"
                stroke={deep}
                strokeOpacity=".2"
                strokeWidth="2"
                strokeLinecap="round"
              />
              {kind === 'Snacks & Instant' || kind === 'noodles' ? (
                <>
                  <rect
                    x="10"
                    y="12"
                    width="20"
                    height="9"
                    rx="3"
                    fill={kind === 'noodles' ? deep : light}
                  />
                  <path
                    d="M14 16h12m-9 3h6"
                    stroke={kind === 'noodles' ? 'white' : deep}
                    strokeWidth="1.7"
                    strokeLinecap="round"
                  />
                  <circle cx="20" cy="26" r="5" fill="#fff0be" />
                  <circle cx="20" cy="26" r="3.3" stroke="#b77b32" strokeDasharray="1 1.6" />
                </>
              ) : (
                <>
                  <circle cx="20" cy="20" r="8" fill={light} />
                  <path
                    d="M20 26V14m0 5-3-3m3 6-4-3m4 6-4-3m4-3 3-3m-3 6 4-3m-4 6 4-3"
                    stroke={deep}
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </>
              )}
            </>
          )}
        </g>
      </svg>
    </span>
  );
}
