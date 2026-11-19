import { Form } from 'informed';
import { Link } from 'react-router-dom';
import { LuLockKeyhole, LuSprout } from 'react-icons/lu';
import Input from '../Input';
import { usePasswordSecurity, type PasswordMode } from './usePasswordSecurity';
import styles from './PasswordSecurity.module.css';
export default function PasswordSecurity({ mode }: { mode: PasswordMode }) {
    const { formApiRef, ...s } = usePasswordSecurity(mode);
    const title =
        mode === 'forgot'
            ? 'Recuperar contraseña'
            : mode === 'reset'
              ? 'Restablecer contraseña'
              : 'Cambiar contraseña';
    return (
        <main className={styles.page}>
            <section
                className={styles.card}
                aria-label={title}
            >
                <Link
                    to="/login"
                    className={styles.brand}
                >
                    <LuSprout aria-hidden="true" /> nutri.io
                </Link>
                <LuLockKeyhole
                    className={styles.icon}
                    aria-hidden="true"
                />
                <h1>{title}</h1>
                <p>
                    {mode === 'forgot'
                        ? 'Solicita un enlace temporal de un solo uso. Por seguridad, no indicaremos si el correo corresponde a una cuenta.'
                        : 'Usa una contraseña diferente de la actual, de 12 a 128 caracteres. Puedes usar una frase larga; no se recorta ni se modifica tu contraseña.'}
                </p>
                {mode === 'forgot' && (
                    <p>
                        Si acabas de solicitar un enlace, espera al menos un
                        minuto antes de volver a intentarlo. Un nuevo envío no
                        invalida por sí solo el enlace anterior.
                    </p>
                )}
                {mode !== 'forgot' && (
                    <p>
                        Al completar el cambio se cerrarán todas las sesiones de
                        esa cuenta. No se modifican pacientes, consultas, menús
                        ni citas.
                    </p>
                )}
                {!s.apiMode ? (
                    <p role="status">
                        Esta función requiere el modo API. No se enviaron datos
                        ni correos.
                    </p>
                ) : mode === 'reset' &&
                  !s.validToken &&
                  !s.done &&
                  !s.uncertain ? (
                    <p role="alert">
                        El enlace está incompleto o ya no está en esta página.
                        Solicita uno nuevo; no se hará ningún cambio automático.
                    </p>
                ) : (
                    !s.done &&
                    !s.uncertain && (
                        <Form
                            formApiRef={formApiRef}
                            validateFields={s.validate}
                            onSubmit={s.submit}
                            noValidate
                            focusOnInvalid
                            className={styles.form}
                        >
                            <fieldset disabled={s.pending}>
                                {mode === 'forgot' ? (
                                    <Input
                                        identifier="email"
                                        label="Correo electrónico"
                                        type="email"
                                        autoComplete="email"
                                        maxLength={254}
                                    />
                                ) : (
                                    <>
                                        {mode === 'change' && (
                                            <Input
                                                identifier="currentPassword"
                                                label="Contraseña actual"
                                                type="password"
                                                autoComplete="current-password"
                                                maxLength={128}
                                            />
                                        )}
                                        <Input
                                            identifier="newPassword"
                                            label="Nueva contraseña"
                                            type="password"
                                            autoComplete="new-password"
                                            maxLength={128}
                                        />
                                        <Input
                                            identifier="confirmPassword"
                                            label="Confirmar nueva contraseña"
                                            type="password"
                                            autoComplete="new-password"
                                            maxLength={128}
                                        />
                                    </>
                                )}
                                <button
                                    type="submit"
                                    aria-busy={s.pending}
                                >
                                    {s.pending
                                        ? 'Procesando de forma segura…'
                                        : mode === 'forgot'
                                          ? 'Solicitar enlace'
                                          : mode === 'reset'
                                            ? 'Restablecer contraseña y cerrar sesiones'
                                            : 'Cambiar contraseña y cerrar sesiones'}
                                </button>
                            </fieldset>
                        </Form>
                    )
                )}
                {s.message && (
                    <p role={s.done ? 'status' : 'alert'}>{s.message}</p>
                )}
                <nav>
                    <Link to="/login">Volver a iniciar sesión</Link>
                    {mode !== 'forgot' && (
                        <Link to="/recuperar-contrasena">
                            Solicitar un nuevo enlace
                        </Link>
                    )}
                    {mode === 'change' && !s.pending && (
                        <Link to="/dashboard/pacientes">
                            Volver al espacio clínico
                        </Link>
                    )}
                </nav>
            </section>
        </main>
    );
}
