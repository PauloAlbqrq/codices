// Converte degradês em formato legado ("type": "gradient", "value": "<css>")
// para o formato atual do Paint ("stops": [{color, position}]).
//
// Uso: pnpm tsx scripts/migrate_legacy_gradients.ts
import "dotenv/config";
import pg from "pg";

const PAINT_COLUMNS = [
  "background",
  "card_background",
  "text_color",
  "post_text_color",
  "accent_color",
  "button_color",
  "button_text_color",
  "border_color",
] as const;

const HEX_COLOR = /#[0-9A-Fa-f]{6}/;

type ParsedGradient = {
  angle: number;
  stops: Array<{ color: string; position: number }>;
};

function parseLegacyGradient(value: string): ParsedGradient | null {
  const match = value
    .trim()
    .match(/^linear-gradient\(\s*(-?\d+(?:\.\d+)?)deg\s*,\s*(.*)\)$/i);
  if (!match) {
    return null;
  }

  const angle = ((Math.round(Number(match[1])) % 360) + 360) % 360;
  const stops = match[2]
    .split(",")
    .map((part) => {
      const color = part.match(HEX_COLOR)?.[0]?.toUpperCase() ?? "";
      const positionMatch = part.match(/(\d+(?:\.\d+)?)%/);
      const position = positionMatch ? Math.round(Number(positionMatch[1])) : 0;
      return { color, position };
    })
    .filter((stop) => stop.color);

  if (stops.length < 2) {
    return null;
  }

  return { angle, stops };
}

function isLegacyGradient(column: unknown): column is { value: string } {
  if (typeof column !== "object" || column === null) {
    return false;
  }

  const record = column as Record<string, unknown>;
  return record.type === "gradient" && !Array.isArray(record.stops) && typeof record.value === "string";
}

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL não definida");
  }

  const client = new pg.Client({ connectionString });
  await client.connect();

  try {
    const { rows } = await client.query<Record<string, unknown>>(
      `SELECT user_id, ${PAINT_COLUMNS.map((column) => `"${column}"`).join(", ")} FROM profile_styles`,
    );

    for (const row of rows) {
      const userId = String(row.user_id);
      const updates: Array<{ column: (typeof PAINT_COLUMNS)[number]; value: ParsedGradient }> = [];

      for (const column of PAINT_COLUMNS) {
        if (!isLegacyGradient(row[column])) {
          continue;
        }

        const parsed = parseLegacyGradient(row[column].value);
        if (!parsed) {
          console.warn(`[pular] ${userId}.${column}: degradê não reconhecido: ${row[column].value}`);
          continue;
        }

        updates.push({ column, value: parsed });
      }

      for (const { column, value } of updates) {
        await client.query(
          `UPDATE profile_styles SET "${column}" = $1 WHERE user_id = $2`,
          [JSON.stringify({ type: "gradient", angle: value.angle, stops: value.stops }), userId],
        );
        console.log(`[ok] ${userId}.${column} convertido para stops`);
      }
    }
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
