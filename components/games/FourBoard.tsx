"use client";
import { COLS, dropFour, fourTurn, fourWin, ROWS } from "@/lib/games";

type Props = { cells: string; last?: number; disabled?: boolean; onDrop: (cells: string, at: number) => void };

export default function FourBoard({ cells, last, disabled, onDrop }: Props) {
  const win = fourWin(cells);
  const turn = fourTurn(cells);
  return (
    <div className="four" data-turn={turn}>
      {Array.from({ length: COLS }, (_, col) => {
        const drop = dropFour(cells, col);
        return (
          <button
            key={col}
            className="four-col"
            disabled={disabled || !drop || !!win}
            aria-label={`Drop in column ${col + 1}`}
            onClick={() => drop && onDrop(drop.cells, drop.at)}
          >
            {Array.from({ length: ROWS }, (_, row) => {
              const at = row * COLS + col;
              return (
                <span
                  key={row}
                  className="four-cell"
                  data-who={cells[at] === "." ? undefined : cells[at]}
                  data-next={drop?.at === at || undefined}
                  data-last={last === at || undefined}
                  data-win={win?.includes(at) || undefined}
                />
              );
            })}
          </button>
        );
      })}
    </div>
  );
}
