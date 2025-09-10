import React from 'react';

type Props = {
  columns: string[];
  hidden: Record<string, boolean>;
  onToggle: (key: string) => void;
};

export default function ColumnToggles({ columns, hidden, onToggle }: Props) {
  return (
    <div className="columnsPanel">
      {columns.map((col) => (
        <label key={col} title={col}>
          <input
            type="checkbox"
            checked={!hidden[col]}
            onChange={() => onToggle(col)}
          />
          <span>{col.replaceAll('\n',' / ')}</span>
        </label>
      ))}
    </div>
  );
}
