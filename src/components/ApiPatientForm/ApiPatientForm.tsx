import { Form } from 'informed';
import { Link } from 'react-router-dom';
import type { ApiPatient } from '../../api/clinical';
import PatientFields from '../PatientFields';
import Select from '../Select';
import Dialog from '../Dialog';
import { legacyNationalities } from '../PatientRegistration/legacyNationalities';
import {
    identityFields,
    identityLabel,
    validateGender,
    validateNationality
} from './patientIdentity';
import { useApiPatientForm } from './useApiPatientForm';
import styles from './ApiPatientForm.module.css';

const genders = [
    { value: '', label: 'Sin especificar' },
    { value: 'Hombre', label: 'Hombre' },
    { value: 'Mujer', label: 'Mujer' }
];
const nationalities = [
    { value: '', label: 'Sin especificar' },
    ...legacyNationalities
];
const selectClasses = {
    input: styles.selectInput,
    standard: styles.selectLabel,
    optionActive: styles.optionActive,
    optionSelected: styles.optionSelected
};
export default function ApiPatientForm({ patient }: { patient?: ApiPatient }) {
    const {
        original,
        initialValues,
        headingRef,
        review,
        message,
        blocked,
        busy,
        submit,
        save,
        closeReview,
        back,
        today
    } = useApiPatientForm(patient);
    return (
        <section className={styles.root}>
            <Link
                to={back}
                className={styles.back}
            >
                Volver {original ? 'al expediente' : 'a pacientes'}
            </Link>
            <header>
                <p>IDENTIDAD DEL PACIENTE · API</p>
                <h1
                    ref={headingRef}
                    tabIndex={-1}
                >
                    {original ? 'Editar paciente' : 'Registrar paciente'}
                </h1>
                <span>
                    Solo nombre y nacimiento son obligatorios. Usa datos
                    ficticios de desarrollo.
                </span>
            </header>
            <p className={styles.note}>
                Este guardado crea o actualiza únicamente la ficha del paciente.
                No registra consultas, evaluación clínica, síntomas, mediciones,
                dietas ni citas.
            </p>
            <Form
                initialValues={initialValues}
                onSubmit={submit}
                noValidate
                focusOnInvalid
                className={styles.form}
            >
                <fieldset
                    disabled={busy || blocked}
                    className={styles.editable}
                >
                    <PatientFields today={today} />
                    <fieldset className={styles.complementary}>
                        <legend>Identidad complementaria</legend>
                        <p>
                            No se infieren datos ni variables clínicas a partir
                            de estos campos.
                        </p>
                        <div className={styles.selects}>
                            <Select
                                name="gender"
                                label="Género (como en el registro original)"
                                options={genders}
                                validate={validateGender}
                                classes={selectClasses}
                            />
                            <Select
                                name="nationality"
                                label="Nacionalidad"
                                options={nationalities}
                                validate={validateNationality}
                                classes={selectClasses}
                            />
                        </div>
                    </fieldset>
                    <p className={styles.note}>
                        Fotografía: almacenamiento pendiente. No se selecciona
                        ni se envía una imagen en este formulario; no se
                        descartarán archivos silenciosamente.
                    </p>
                    <button
                        type="submit"
                        className={styles.primary}
                    >
                        Revisar {original ? 'cambios' : 'datos'}
                    </button>
                </fieldset>
                {message && !review && (
                    <p
                        role="alert"
                        className={styles.message}
                    >
                        {message}
                    </p>
                )}
                {blocked && !review && (
                    <Link
                        className={styles.back}
                        to={original ? back : '/dashboard/pacientes'}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        Comprobar {original ? 'expediente' : 'directorio'} en
                        otra pestaña
                    </Link>
                )}
                {!busy && (
                    <Link
                        to={back}
                        className={styles.back}
                    >
                        Cancelar sin guardar
                    </Link>
                )}
            </Form>
            {review && (
                <Dialog
                    isOpen
                    onClose={closeReview}
                    ariaLabel="Confirmar guardado del paciente"
                >
                    <div className={styles.review}>
                        <h2>Revisa antes de guardar</h2>
                        <p>
                            Aún no se han enviado estos datos. Guardar no crea
                            una consulta ni confirma una evaluación clínica.
                        </p>
                        <dl>
                            {identityFields.map(({ key, label }) => (
                                <div key={key}>
                                    <dt>{label}</dt>
                                    {original && (
                                        <dd>
                                            Actual:{' '}
                                            {identityLabel(key, original[key])}
                                        </dd>
                                    )}
                                    <dd>
                                        {original ? 'Propuesto: ' : ''}
                                        {identityLabel(key, review[key])}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                        {message && (
                            <p
                                role="alert"
                                className={styles.message}
                            >
                                {message}
                            </p>
                        )}
                        <div className={styles.actions}>
                            <button
                                type="button"
                                onClick={closeReview}
                                disabled={busy}
                            >
                                Volver al formulario
                            </button>
                            <button
                                type="button"
                                className={styles.primary}
                                disabled={busy || blocked}
                                aria-busy={busy}
                                onClick={save}
                            >
                                {busy
                                    ? 'Guardando paciente…'
                                    : 'Guardar paciente'}
                            </button>
                        </div>
                        {blocked && (
                            <Link
                                className={styles.back}
                                to={original ? back : '/dashboard/pacientes'}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                Comprobar{' '}
                                {original ? 'expediente' : 'directorio'} en otra
                                pestaña
                            </Link>
                        )}
                    </div>
                </Dialog>
            )}
        </section>
    );
}
