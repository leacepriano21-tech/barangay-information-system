// Plain HTML/CSS charts. Every value is also written as text, so they read fine without the bars.
import styles from './Charts.module.css';

function headingId(title) {
  return `chart-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
}

function percentOf(count, total) {
  return total > 0 ? Math.round((count / total) * 100) : 0;
}

/** Horizontal bar chart; bar lengths are relative to the largest value. */
export function BarChart({ title, data, color = 'var(--color-primary)' }) {
  const max = Math.max(1, ...data.map((item) => item.count));
  const total = data.reduce((sum, item) => sum + item.count, 0);

  return (
    <section className="card" aria-labelledby={headingId(title)}>
      <h2 className="card-title" id={headingId(title)}>
        {title}
      </h2>
      <ul className={styles.bars}>
        {data.map(({ label, count }) => (
          <li key={label} className={styles.row}>
            <span className={styles.label}>{label}</span>
            <span className={styles.track} aria-hidden="true">
              <span
                className={styles.fill}
                style={{ width: `${(count / max) * 100}%`, background: color }}
              />
            </span>
            <span className={styles.value}>
              {count} <span className={styles.percent}>({percentOf(count, total)}%)</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const SPLIT_COLORS = ['#1f4e8c', '#c8506f', '#6b7a90'];

/** One stacked bar showing how a total divides into parts (e.g. male / female). */
export function SplitBar({ title, data }) {
  const total = data.reduce((sum, item) => sum + item.count, 0);

  return (
    <section className="card" aria-labelledby={headingId(title)}>
      <h2 className="card-title" id={headingId(title)}>
        {title}
      </h2>
      <div className={styles.split} aria-hidden="true">
        {data.map(({ label, count }, index) => (
          <span
            key={label}
            style={{
              width: `${total > 0 ? (count / total) * 100 : 0}%`,
              background: SPLIT_COLORS[index],
            }}
          />
        ))}
      </div>
      <ul className={styles.legend}>
        {data.map(({ label, count }, index) => (
          <li key={label}>
            <span className={styles.swatch} style={{ background: SPLIT_COLORS[index] }} />
            <span className={styles.legendLabel}>{label}</span>
            <strong>{count}</strong>
            <span className={styles.percent}>({percentOf(count, total)}%)</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
