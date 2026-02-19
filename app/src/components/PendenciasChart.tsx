import Highcharts from 'highcharts'
import HighchartsReact from 'highcharts-react-official'

type Row = Record<string, unknown>

interface Props {
  /** Raw rows from the Superset query */
  data: Row[]
  /** Column metadata returned by the API */
  columns: { name: string; type: string }[]
  /**
   * Optional explicit column bindings.
   * When omitted the component auto-detects:
   *   groupCol   → 1st text column  (x-axis categories / "Area")
   *   stackCol   → 2nd text column  (series names     / "Categoria")
   *   valueCol   → 1st numeric col  (bar height       / count)
   */
  groupCol?: string
  stackCol?: string
  valueCol?: string
}

// ---------------------------------------------------------------------------
// Column-role detection
// ---------------------------------------------------------------------------
const NUMERIC_TYPES = new Set([
  'INT', 'INTEGER', 'BIGINT', 'SMALLINT', 'FLOAT', 'DOUBLE', 'DECIMAL',
  'NUMERIC', 'REAL', 'NUMBER', 'LONG', 'TINYINT', 'MEDIUMINT',
])

function isNumericType(type: string) {
  return NUMERIC_TYPES.has(type.toUpperCase().split('(')[0].trim())
}

function detectColumns(
  columns: { name: string; type: string }[],
  groupCol?: string,
  stackCol?: string,
  valueCol?: string,
) {
  const textCols = columns.filter((c) => !isNumericType(c.type)).map((c) => c.name)
  const numCols  = columns.filter((c) =>  isNumericType(c.type)).map((c) => c.name)

  return {
    group: groupCol ?? textCols[0] ?? columns[0]?.name,
    stack: stackCol ?? textCols[1] ?? textCols[0] ?? columns[1]?.name,
    value: valueCol ?? numCols[0]  ?? columns[columns.length - 1]?.name,
  }
}

// ---------------------------------------------------------------------------
// Data → Highcharts series transformation
// ---------------------------------------------------------------------------
function buildSeries(
  data: Row[],
  groupCol: string,
  stackCol: string,
  valueCol: string,
): { categories: string[]; series: Highcharts.SeriesColumnOptions[] } {
  const categories  = [...new Set(data.map((r) => String(r[groupCol]  ?? '')))]
  const stackNames  = [...new Set(data.map((r) => String(r[stackCol]  ?? '')))]

  // Build a O(1) lookup: "group||stack" → value
  const lookup = new Map<string, number>()
  for (const row of data) {
    const key = `${row[groupCol]}||${row[stackCol]}`
    lookup.set(key, Number(row[valueCol]) || 0)
  }

  const series: Highcharts.SeriesColumnOptions[] = stackNames.map((name) => ({
    type: 'column',
    name,
    // All series share the same stack → they stack on top of each other per category
    stack: 'total',
    data: categories.map((cat) => lookup.get(`${cat}||${name}`) ?? 0),
  }))

  return { categories, series }
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
export default function PendenciasChart({ data, columns, groupCol, stackCol, valueCol }: Props) {
  const detected = detectColumns(columns, groupCol, stackCol, valueCol)
  const { categories, series } = buildSeries(data, detected.group, detected.stack, detected.value)

  const options: Highcharts.Options = {
    chart: {
      type: 'column',
      style: { fontFamily: 'inherit' },
      backgroundColor: 'transparent',
    },
    title: { text: undefined },
    xAxis: {
      categories,
      crosshair: true,
      labels: { style: { fontSize: '12px' } },
    },
    yAxis: {
      min: 0,
      title: { text: 'Pendências' },
      stackLabels: {
        enabled: true,
        style: { fontWeight: 'bold', color: '#666' },
      },
    },
    legend: {
      layout: 'horizontal',
      align: 'center',
      verticalAlign: 'bottom',
    },
    tooltip: {
      headerFormat: '<b>{point.x}</b><br/>',
      pointFormat: '{series.name}: {point.y}<br/>Total: {point.stackTotal}',
    },
    plotOptions: {
      column: {
        stacking: 'normal',
        dataLabels: { enabled: false },
        borderRadius: 3,
        groupPadding: 0.15,
      },
    },
    series,
    credits: { enabled: false },
  }

  return (
    <HighchartsReact
      highcharts={Highcharts}
      options={options}
      containerProps={{ style: { width: '100%', height: '100%' } }}
    />
  )
}
