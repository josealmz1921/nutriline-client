import type { ApiConsultation } from '../../api/clinical';
import type { AssessmentResult } from '../../api/assessment';
import type {
    ReportModel,
    ReportSection
} from '../PdfReportDocument/reportModel';
import { measurements, measurementStates } from '../Anthropometry/measurements';
import { biochemicalDeterminations } from '../Biochemistry/biochemistryModel';
import { recallMeals } from '../DietaryRecall/recallModel';
import { recallNutrients } from '../DietaryRecall/recallNutrients';
import { habitNumbers, activityLevels } from '../Habits/habitsModel';
import {
    boneAuthors,
    densityAuthors,
    exerciseOptions,
    fatAuthors,
    metabolicAuthors,
    muscleAuthors,
    residualAuthors,
    stressOptions
} from '../AssessmentFormulas/formulaCatalog';
import { formatLocalDateTime, formatTimeZone } from '../../utils/dateTime';

// Deliberately no calculation imports: this is a presentation of persisted data only.
const record = (value: unknown): Record<string, unknown> =>
    value && typeof value === 'object' && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : {};
const text = (value: unknown) =>
    typeof value === 'string' && value.trim() ? value : 'No registrado';
const state = (value: unknown) =>
    value === 'captured'
        ? 'Capturado'
        : value === 'notPerformed'
          ? 'No realizado (declarado)'
          : value === 'unavailable'
            ? 'No disponible (declarado)'
            : 'Sin registrar';
const format = (value: number | null, unit: string) =>
    value === null
        ? 'Sin resultado'
        : `${value.toLocaleString('es-MX', { maximumFractionDigits: 6 })}${unit ? ` ${unit}` : ''}`;
const options = (
    value: unknown,
    items: readonly { value: string; label: string }[]
) => items.find((item) => item.value === value)?.label || text(value);
const formulaIds = [
    'bmr',
    'exercise',
    'stress',
    'expenditure',
    'consumption',
    'balance',
    'fat',
    'fatKg',
    'density',
    'bone',
    'residual',
    'muscle',
    'bmi'
];
const anthropometryIds = [
    'bmi',
    'waistHip',
    'waistHeight',
    'endomorphy',
    'mesomorphy',
    'ectomorphy',
    'pointX',
    'pointY'
];
function assertResults(results: AssessmentResult[]) {
    const expected = new Set([
        ...anthropometryIds.map((id) => `anthropometry:${id}`),
        ...formulaIds.map((id) => `formulas:${id}`),
        ...recallNutrients.map((row) => `recall:${row.id}`),
        'activities:metMinutes',
        'activities:kcal'
    ]);
    if (!Array.isArray(results) || results.length !== expected.size)
        throw new Error(
            'Los resultados persistidos están incompletos. No se generará un reporte parcial como si fuera completo.'
        );
    for (const row of results) {
        if (
            !expected.delete(`${row.group}:${row.id}`) ||
            (row.value !== null && !Number.isFinite(row.value)) ||
            (row.subtotal != null && !Number.isFinite(row.subtotal)) ||
            typeof row.detail !== 'string' ||
            typeof row.unit !== 'string' ||
            typeof row.label !== 'string'
        )
            throw new Error(
                'El formato de los resultados guardados no es compatible. No se sustituirán por cálculos locales.'
            );
    }
}

export function buildSavedConsultationReport(
    consultation: ApiConsultation
): ReportModel {
    const sections: ReportSection[] = [
        {
            title: 'Identificación de la consulta guardada',
            rows: [
                { label: 'Consulta', value: consultation.id },
                { label: 'Paciente · ID', value: consultation.patientId },
                {
                    label: 'Atención · instante registrado',
                    value: consultation.occurredAt
                },
                { label: 'Registro creado', value: consultation.createdAt },
                { label: 'Motivo', value: text(consultation.reason) },
                {
                    label: 'Notas del profesional',
                    value: text(consultation.notes)
                }
            ],
            paragraphs: [
                'Copia generada localmente desde la consulta persistida. No modifica la consulta ni almacena el archivo PDF en el servidor. Datos ficticios: sin firma, cédula ni aprobación clínica. No incluye menú prescrito ni cita.'
            ]
        }
    ];
    const model: ReportModel = {
        kind: 'consultation',
        title: 'Reporte de consulta guardada',
        patient: `Paciente · ${consultation.patientId}`,
        birthDate: 'No registrado en esta consulta',
        referenceLabel: 'Atención registrada',
        referenceDate: consultation.occurredAt,
        professional: 'No registrado en esta consulta',
        fileName: `nutriline-consulta-${consultation.id.replace(/[^a-zA-Z0-9-]/g, '_')}.pdf`,
        sections,
        point: null,
        persistedConsultation: {
            id: consultation.id,
            provenance: 'Registro mínimo histórico'
        }
    };
    if (
        consultation.assessmentVersion == null &&
        consultation.assessment == null
    ) {
        sections.push({
            title: 'Alcance histórico',
            paragraphs: [
                'Consulta con contrato mínimo, sin evaluación ampliada persistida. No se completan síntomas, bioquímica, R24, hábitos ni fórmulas usando datos actuales del paciente o cálculos nuevos. No hay nombre ni nacimiento de referencia guardados en este contrato.'
            ]
        });
        const a = consultation.anthropometry;
        sections.push({
            title: 'Mediciones registradas',
            paragraphs: a
                ? [`Medición: ${a.measuredAt}`]
                : ['Sin mediciones registradas; ausencia no es cero.'],
            rows: a
                ? [
                      { label: 'Peso', value: `${a.weightKg} kg` },
                      { label: 'Talla', value: `${a.heightCm} cm` },
                      {
                          label: 'Cintura',
                          value:
                              a.waistCm == null
                                  ? 'No registrada'
                                  : `${a.waistCm} cm`
                      },
                      {
                          label: 'Cadera',
                          value:
                              a.hipCm == null
                                  ? 'No registrada'
                                  : `${a.hipCm} cm`
                      }
                  ]
                : []
        });
        sections.push({
            title: 'Cálculos persistidos del servidor',
            rows: consultation.calculations.map((row) => ({
                label: `${row.methodCode} · Versión ${row.methodVersion}`,
                value: `${row.value} ${row.unit}\nCalculado: ${row.calculatedAt}`
            })),
            paragraphs: consultation.calculations.length
                ? []
                : ['Sin cálculos registrados.']
        });
        return model;
    }
    const a = consultation.assessment;
    if (consultation.assessmentVersion !== 1 || !a || a.schemaVersion !== 1)
        throw new Error(
            'La versión de esta evaluación no es compatible con el PDF. No se exportarán datos parciales.'
        );
    if (!a.patientSnapshot || a.patientSnapshot.id !== consultation.patientId)
        throw new Error(
            'Falta la identidad histórica coherente de esta consulta. No se usará la ficha actual del paciente.'
        );
    const server = a.serverCalculations;
    if (
        server &&
        (server.engineVersion !== 'nutriline-server-assessment-1' ||
            server.resultsOrigin !== 'server' ||
            server.clinicalApproval !== false)
    )
        throw new Error(
            'La versión del motor guardado no es compatible. No se sustituirán sus resultados por los del cliente.'
        );
    if (
        !server &&
        (a.engineVersion !== 'nutriline-client-assessment-1' ||
            a.resultsOrigin !== 'client-snapshot')
    )
        throw new Error(
            'El origen de los resultados históricos no es compatible.'
        );
    const results = server ? server.results : a.results;
    assertResults(results);
    const c = a.captures;
    if (
        !c ||
        ![
            'anthropometry',
            'biochemistry',
            'recall',
            'habits',
            'formulas'
        ].every(
            (key) =>
                c[key as keyof typeof c] &&
                typeof c[key as keyof typeof c] === 'object'
        )
    )
        throw new Error(
            'Faltan secciones persistidas. No se generará una evaluación completa con datos parciales.'
        );
    for (const row of results) {
        const active =
            row.group === 'anthropometry'
                ? c.anthropometry.measurementAvailability === 'captured'
                : row.group === 'activities'
                  ? c.habits.availability === 'captured' &&
                    ['captured', 'none'].includes(
                        String(c.habits.activityStatus)
                    )
                  : c[row.group].availability === 'captured';
        if (!active && (row.value !== null || row.subtotal != null))
            throw new Error(
                'Hay resultados incompatibles con las exclusiones guardadas. No se exportarán como hallazgos ni se corregirán con cálculos nuevos.'
            );
    }
    model.patient = text(a.patientSnapshot.fullName);
    model.birthDate = text(a.patientSnapshot.birthDate);
    model.referenceDate = `${formatLocalDateTime(a.localTimes.occurredAt)} (${formatTimeZone(a.timeZone)})`;
    model.persistedConsultation!.provenance = server
        ? `Servidor · ${server.engineVersion}`
        : 'Instantánea histórica del cliente · No verificada por servidor';
    sections.push({
        title: 'Origen y trazabilidad',
        paragraphs: [
            server
                ? 'Resultados calculados por el servidor al guardar; no se recalculan para este PDF. Calcular no verifica aplicabilidad clínica ni equivale a aprobación profesional.'
                : 'Evaluación histórica: resultados declarados por el cliente, no verificados por servidor. Se exporta su instantánea original, sin recalcularla ni presentarla como cálculo del servidor.',
            'Se usa el nombre y nacimiento conservados al guardar, no la ficha actual ni la cuenta que descarga. No se registró identidad firmante del profesional; no se inventa ni se atribuye a quien descarga.',
            'Borradores excluidos permanecen en el registro, pero no se exportan como hallazgos ni alimentan resultados.'
        ],
        rows: [
            { label: 'Versión de captura', value: String(a.schemaVersion) },
            {
                label: 'Origen de resultados',
                value: model.persistedConsultation!.provenance
            },
            { label: 'Horario local de atención', value: model.referenceDate },
            {
                label: 'Medición · horario local',
                value: a.localTimes.measuredAt
                    ? `${formatLocalDateTime(a.localTimes.measuredAt)} (${formatTimeZone(a.timeZone)})`
                    : 'Sin fecha de medición registrada'
            },
            { label: 'Medición · instante', value: text(a.measuredAt) },
            {
                label: 'Referencia de fórmulas',
                value:
                    c.formulas.availability === 'captured'
                        ? text(c.formulas.referenceDate)
                        : state(c.formulas.availability)
            },
            ...(server
                ? [
                      { label: 'Fecha de cálculo', value: server.calculatedAt },
                      { label: 'Catálogo', value: server.catalogVersion },
                      { label: 'Hash de entradas', value: server.inputsHash },
                      { label: 'Aritmética', value: server.arithmetic }
                  ]
                : [
                      {
                          label: 'Motor histórico del cliente',
                          value: a.engineVersion
                      }
                  ])
        ]
    });
    sections.push({
        title: 'Signos y síntomas referidos',
        paragraphs: [
            a.symptoms.length
                ? a.symptoms.join(', ')
                : 'No registrados; no confirma ausencia.'
        ]
    });
    const m = c.anthropometry;
    sections.push({
        title: 'Antropometría capturada',
        paragraphs: [state(m.measurementAvailability)],
        rows:
            m.measurementAvailability === 'captured'
                ? [
                      {
                          label: 'Estado de medición',
                          value: options(m.measurementState, measurementStates)
                      },
                      ...[
                          ...measurements,
                          {
                              id: 'supraspinale',
                              label: 'Pliegue supraespinal',
                              unit: 'mm'
                          }
                      ].map((field) => ({
                          label: field.label,
                          value:
                              typeof m[field.id] === 'string' &&
                              String(m[field.id]).trim()
                                  ? `${m[field.id]} ${field.unit}`
                                  : 'No registrado'
                      }))
                  ]
                : []
    });
    const bio = c.biochemistry;
    const bioActive =
        bio.availability === 'captured' ||
        bio.availability == null ||
        bio.availability === '';
    sections.push({
        title: 'Bioquímica',
        paragraphs: [
            bioActive
                ? 'Transcripción del laboratorio, sin interpretación automática ni rangos históricos añadidos.'
                : state(bio.availability)
        ],
        rows: bioActive
            ? [
                  { label: 'Fecha de muestra', value: text(bio.collectedOn) },
                  { label: 'Laboratorio', value: text(bio.laboratory) },
                  ...biochemicalDeterminations.map((item) => {
                      const entry = record(record(bio.results)[item.id]);
                      return {
                          label: item.label,
                          value: `Valor: ${text(entry.value)} · Unidad: ${text(entry.unit)}\nReferencia: ${text(entry.reference)}\nInterpretación manual: ${text(entry.interpretation)}`
                      };
                  })
              ]
            : []
    });
    sections.push({
        title: 'Recordatorio de 24 horas · No es una dieta prescrita',
        paragraphs: [
            state(c.recall.availability),
            'Consumo declarado, no menú recomendado. Referencias históricas limitadas; datos desconocidos nunca se convierten en cero.'
        ]
    });
    if (c.recall.availability === 'captured')
        for (const meal of recallMeals) {
            const entry = record(record(c.recall.meals)[meal.id]);
            sections.push({
                title: meal.label,
                paragraphs: [
                    entry.status === 'notConsumed'
                        ? 'Sin consumo (declarado).'
                        : entry.status === 'captured'
                          ? 'Consumo declarado.'
                          : 'Información no disponible.'
                ],
                rows:
                    entry.status === 'captured' &&
                    Array.isArray(entry.preparations)
                        ? entry.preparations.map((value) => {
                              const prep = record(value);
                              return {
                                  label: text(prep.name),
                                  value: Array.isArray(prep.foods)
                                      ? prep.foods
                                            .map((value) => {
                                                const food = record(value);
                                                return `${text(food.name)} · ${text(food.quantity)} ${text(food.unit)} · Referencia: ${text(food.catalogId)}`;
                                            })
                                            .join('\n')
                                      : 'Sin alimentos registrados'
                              };
                          })
                        : []
            });
        }
    const h = c.habits;
    sections.push({
        title: 'Hábitos y actividad declarada',
        paragraphs: [state(h.availability)],
        rows:
            h.availability === 'captured'
                ? [
                      {
                          label: 'Alimentos que prefiere',
                          value: text(h.preferred)
                      },
                      {
                          label: 'Alimentos que no le gustan',
                          value: text(h.disliked)
                      },
                      ...habitNumbers.map((field) => ({
                          label: field.label,
                          value: text(h[field.id])
                      })),
                      {
                          label: 'Nivel de actividad',
                          value: options(h.activityLevel, activityLevels)
                      },
                      {
                          label: 'Disponibilidad de actividad',
                          value:
                              h.activityStatus === 'none'
                                  ? 'Ninguna actividad (declarado)'
                                  : state(h.activityStatus)
                      },
                      ...(h.activityStatus === 'captured' &&
                      Array.isArray(h.activities)
                          ? h.activities.map((value) => {
                                const entry = record(value);
                                return {
                                    label: text(entry.name),
                                    value: `${text(entry.duration)} ${entry.unit === 'hours' ? 'horas' : entry.unit === 'minutes' ? 'minutos' : text(entry.unit)} · MET: ${text(entry.met)}\nFuente: ${text(entry.source)}`
                                };
                            })
                          : [])
                  ]
                : []
    });
    const f = c.formulas;
    sections.push({
        title: 'Selección de fórmulas e interpretaciones manuales',
        paragraphs: [state(f.availability)],
        rows:
            f.availability === 'captured'
                ? [
                      {
                          label: 'Sexo de ecuación',
                          value:
                              f.sex === 'male'
                                  ? 'Masculino'
                                  : f.sex === 'female'
                                    ? 'Femenino'
                                    : 'Sin determinar'
                      },
                      {
                          label: 'Población declarada',
                          value:
                              f.population === 'generalAdult'
                                  ? 'Adulta general'
                                  : f.population === 'other'
                                    ? 'Otra / No aplicable'
                                    : 'Sin determinar'
                      },
                      ...(
                          [
                              [
                                  'Metabolismo',
                                  f.metabolicAuthor,
                                  metabolicAuthors
                              ],
                              ['Actividad', f.exercise, exerciseOptions],
                              ['Estrés', f.stress, stressOptions],
                              ['Grasa', f.fatAuthor, fatAuthors],
                              ['Densidad', f.densityAuthor, densityAuthors],
                              ['Masa ósea', f.boneAuthor, boneAuthors],
                              [
                                  'Masa residual',
                                  f.residualAuthor,
                                  residualAuthors
                              ],
                              ['Masa muscular', f.muscleAuthor, muscleAuthors]
                          ] as const
                      ).map(([label, value, catalog]) => ({
                          label,
                          value: options(value, catalog)
                      })),
                      {
                          label: 'Interpretación manual de grasa',
                          value: text(f.fatInterpretation)
                      },
                      {
                          label: 'Interpretación manual de IMC',
                          value: text(f.bmiInterpretation)
                      }
                  ]
                : []
    });
    for (const [group, title] of [
        ['anthropometry', 'Resultados antropométricos persistidos'],
        ['recall', 'Nutrientes R24 persistidos'],
        ['activities', 'Resultados de actividad persistidos'],
        ['formulas', 'Resultados de fórmulas persistidos']
    ] as const) {
        sections.push({
            title,
            paragraphs: [
                'Sin recalcular. Ausencia de resultado no equivale a cero. Subtotales R24 no son totales diarios; métodos pendientes permanecen sin resultado.'
            ],
            rows: results
                .filter((row) => row.group === group)
                .map((row) => ({
                    label: row.label,
                    value: `${format(row.value, row.unit)}${group === 'recall' ? `\nSubtotal conocido: ${row.subtotal == null ? 'No disponible' : format(row.subtotal, row.unit)}` : ''}\n${row.detail}${server && 'methodCode' in row ? `\nMétodo: ${row.methodCode} · Versión ${'methodVersion' in row ? row.methodVersion : 'No registrada'} · Estado ${'status' in row ? row.status : 'No registrado'}` : ''}`
                }))
        });
    }
    const x = results.find(
        (row) => row.group === 'anthropometry' && row.id === 'pointX'
    )!.value;
    const y = results.find(
        (row) => row.group === 'anthropometry' && row.id === 'pointY'
    )!.value;
    model.point =
        m.measurementAvailability === 'captured' && x !== null && y !== null
            ? { x, y }
            : null;
    if (consultation.calculations.length)
        sections.push({
            title: 'Cálculos decimales persistidos en servidor',
            paragraphs: [
                'Se conserva la representación del servidor, sin sustituirla por un cálculo del navegador.'
            ],
            rows: consultation.calculations.map((row) => ({
                label: `${row.methodCode} · Versión ${row.methodVersion}`,
                value: `${row.value} ${row.unit}\nCalculado: ${row.calculatedAt}`
            }))
        });
    return model;
}
