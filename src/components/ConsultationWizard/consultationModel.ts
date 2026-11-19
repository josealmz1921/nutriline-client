import type { BiochemistryData } from '../Biochemistry/biochemistryModel';
import type {
    FormulaContext,
    FormulaData
} from '../AssessmentFormulas/formulaModel';
import type { ConsultationInformationData } from '../ConsultationInformation/useConsultationInformation';

export interface ConsultationPatient {
    id: string;
    name: string;
    birthDate: string;
    email: string;
    phone: string;
    occupation: string | null;
    status: 'active' | 'archived';
    updatedAt?: string;
}
export type CaptureSection =
    'anthropometry' | 'biochemistry' | 'recall' | 'habits' | 'formulas';
export interface ConsultationReview {
    info: ConsultationInformationData;
    context: FormulaContext;
    biochemistry: BiochemistryData;
    formulas: FormulaData;
    captures: Record<CaptureSection, Record<string, unknown>>;
    clientRequestId: string;
    patientUpdatedAt?: string;
}
