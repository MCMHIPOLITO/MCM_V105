import React from 'react';

type Props = {
  rows: Record<string, any>[];
  hidden: Record<string, boolean>;
};

export default function DataTable({ rows, hidden }: Props) {
  if (!rows.length) return <div className="small">No fixtures in play.</div>;
  const columns = Object.keys(rows[0]).filter((c) => !hidden[c]);
  return (
    <div className="tableWrap">
      <table>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c}>
                {c.split('\n').map((line, i) => (
                  <div key={i}>{line}</div>
                ))}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => (
            <tr key={idx}>
              {columns.map((c) => (
                <td key={c} className="valueCell">
                  {row[c] ?? ''}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
