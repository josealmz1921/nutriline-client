import {
    Circle,
    Document,
    Line,
    Page,
    Rect,
    Svg,
    Text,
    View
} from '@react-pdf/renderer';
import type { ReportModel, ReportSection } from './reportModel';
import { styles } from './pdfReportStyles';

type Row = NonNullable<ReportSection['rows']>[number];
const keepRow = (row: Row, menu: boolean) =>
    row.value.length + row.label.length <= (menu ? 1500 : 500) &&
    row.value.split('\n').length <= 30;
const renderRow = (row: Row, index: number, menu: boolean) => (
    <View
        key={index}
        wrap={!keepRow(row, menu)}
        style={styles.row}
    >
        <Text style={styles.label}>{row.label}</Text>
        <Text style={styles.value}>{row.value}</Text>
    </View>
);

export default function PdfReportDocument({ model }: { model: ReportModel }) {
    const saved = model.persistedConsultation || model.persistedMenu;
    const savedLabel = model.persistedMenu
        ? 'MENÚ GUARDADO'
        : 'CONSULTA GUARDADA';
    const extent = model.point
        ? Math.max(
              5,
              Math.ceil(
                  Math.max(Math.abs(model.point.x), Math.abs(model.point.y)) / 5
              ) * 5
          )
        : 5;
    const x = model.point ? 125 + (model.point.x / extent) * 95 : null;
    const y = model.point ? 125 - (model.point.y / extent) * 95 : null;
    return (
        <Document
            title={model.title}
            author="nutri.io · Demostración"
            subject={
                saved
                    ? `Copia de ${savedLabel.toLowerCase()} con datos ficticios. Sin firma ni aprobación clínica.`
                    : 'Borrador con datos ficticios, sin guardar ni aprobación clínica'
            }
            language="es-MX"
        >
            <Page
                size="A4"
                style={styles.page}
                wrap
            >
                <View
                    fixed
                    style={styles.header}
                >
                    <Text style={styles.brand}>nutri.io</Text>
                    <Text style={styles.headerNote}>
                        ESPACIO DE NUTRICIÓN{'\n'}Profesional:{' '}
                        {model.professional || 'sin configurar'} · Sin firma ni
                        cédula
                    </Text>
                </View>
                <Text style={styles.title}>{model.title}</Text>
                <Text style={styles.warning}>
                    {saved
                        ? `COPIA DE ${savedLabel} · DATOS FICTICIOS\n${saved.provenance}`
                        : 'BORRADOR · DATOS FICTICIOS · SIN GUARDAR'}
                    {'\n'}
                    {model.kind === 'menu'
                        ? 'Menú de demostración. No es una prescripción aprobada ni un documento clínico validado.'
                        : 'No es un documento clínico validado, una dieta prescrita ni una aprobación profesional.'}
                </Text>
                <View style={styles.identity}>
                    <Text style={styles.patient}>{model.patient}</Text>
                    <Text style={styles.muted}>
                        Nacimiento: {model.birthDate} ·{' '}
                        {model.referenceLabel || 'Referencia de fórmulas'}:{' '}
                        {model.referenceDate}
                    </Text>
                </View>
                {model.sections.map((section, index) => {
                    const first = section.rows?.[0];
                    const menu = model.kind === 'menu';
                    const keepParagraphs =
                        (section.paragraphs || []).join('\n').length <= 500 &&
                        (section.paragraphs || []).join('\n').split('\n')
                            .length <= 15;
                    const keepFirst =
                        keepParagraphs && first && keepRow(first, menu);
                    return (
                        <View key={`${index}-${section.title}`}>
                            <View wrap={false}>
                                <Text
                                    style={styles.sectionTitle}
                                    minPresenceAhead={30}
                                >
                                    {section.title}
                                </Text>
                                {keepParagraphs &&
                                    section.paragraphs?.map((paragraph, i) => (
                                        <Text
                                            key={i}
                                            style={styles.paragraph}
                                        >
                                            {paragraph}
                                        </Text>
                                    ))}
                                {keepFirst && renderRow(first, 0, menu)}
                            </View>
                            {!keepParagraphs &&
                                section.paragraphs?.map((paragraph, i) => (
                                    <Text
                                        key={i}
                                        style={styles.paragraph}
                                    >
                                        {paragraph}
                                    </Text>
                                ))}
                            {(keepFirst
                                ? section.rows?.slice(1)
                                : section.rows
                            )?.map((row, i) => renderRow(row, i, menu))}
                        </View>
                    );
                })}
                {(model.kind === 'anthropometry' ||
                    model.kind === 'evaluation' ||
                    (model.kind === 'consultation' && model.point)) && (
                    <View wrap={false}>
                        <Text style={styles.sectionTitle}>
                            Somatotipo · Proyección Heath–Carter
                        </Text>
                        {model.point && x !== null && y !== null ? (
                            <>
                                <Svg
                                    viewBox="0 0 250 250"
                                    style={styles.chart}
                                >
                                    <Rect
                                        x="30"
                                        y="30"
                                        width="190"
                                        height="190"
                                        fill="#f0f7f7"
                                        stroke="#7b9199"
                                        strokeWidth="1"
                                    />
                                    <Line
                                        x1="30"
                                        y1="125"
                                        x2="220"
                                        y2="125"
                                        stroke="#7b9199"
                                        strokeWidth="1"
                                    />
                                    <Line
                                        x1="125"
                                        y1="30"
                                        x2="125"
                                        y2="220"
                                        stroke="#7b9199"
                                        strokeWidth="1"
                                    />
                                    <Text
                                        style={styles.chartLabel}
                                        x="125"
                                        y="17"
                                        textAnchor="middle"
                                        fill="#115e59"
                                    >
                                        Y · Mesomorfia
                                    </Text>
                                    <Text
                                        style={styles.chartLabel}
                                        x="125"
                                        y="244"
                                        textAnchor="middle"
                                        fill="#115e59"
                                    >
                                        X · Ectomorfia - Endomorfia
                                    </Text>
                                    <Text
                                        style={styles.chartLabel}
                                        x="30"
                                        y="139"
                                        fill="#526873"
                                    >
                                        -{extent}
                                    </Text>
                                    <Text
                                        style={styles.chartLabel}
                                        x="208"
                                        y="139"
                                        fill="#526873"
                                    >
                                        {extent}
                                    </Text>
                                    <Text
                                        style={styles.chartLabel}
                                        x="132"
                                        y="37"
                                        fill="#526873"
                                    >
                                        {extent}
                                    </Text>
                                    <Text
                                        style={styles.chartLabel}
                                        x="132"
                                        y="218"
                                        fill="#526873"
                                    >
                                        -{extent}
                                    </Text>
                                    <Circle
                                        cx={x}
                                        cy={y}
                                        r="4"
                                        fill="#115e59"
                                    />
                                </Svg>
                                <Text style={styles.paragraph}>
                                    X: {model.point.x.toFixed(2)} · Y:{' '}
                                    {model.point.y.toFixed(2)}. Escala igual en
                                    ambos ejes: ±{extent}. Sin zonas de
                                    interpretación ni metas.
                                </Text>
                            </>
                        ) : (
                            <Text style={styles.paragraph}>
                                Sin punto calculable: faltan datos válidos para
                                las tres componentes. No se dibuja un punto
                                ficticio en el origen.
                            </Text>
                        )}
                    </View>
                )}
                <View
                    fixed
                    style={styles.footer}
                >
                    <Text>
                        {saved
                            ? `Copia de ${savedLabel.toLowerCase()} · Datos ficticios · Sin aprobación clínica`
                            : 'BORRADOR · Sin guardar · Uso de demostración'}
                    </Text>
                </View>
                <Text
                    fixed
                    style={styles.pageCounter}
                    render={({ pageNumber, totalPages }) =>
                        `${pageNumber} / ${totalPages}`
                    }
                />
            </Page>
        </Document>
    );
}
