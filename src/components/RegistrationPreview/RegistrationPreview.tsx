import { Form } from 'informed';
import { LuArrowLeft, LuSprout } from 'react-icons/lu';
import { Link } from 'react-router-dom';
import Input from '../Input';
import styles from './RegistrationPreview.module.css';
import { useRegistrationPreview } from './useRegistrationPreview';

export default function RegistrationPreview() {
    useRegistrationPreview();

    return (
        <main className={styles.page}>
            <section
                className={styles.card}
                aria-labelledby="registration-title"
            >
                <Link
                    className={styles.back}
                    to="/"
                    reloadDocument
                >
                    <LuArrowLeft aria-hidden="true" /> Volver al inicio
                </Link>
                <div className={styles.brand}>
                    <LuSprout aria-hidden="true" /> nutri.io
                </div>
                <h1 id="registration-title">Crear cuenta</h1>
                <p
                    id="registration-notice"
                    className={styles.notice}
                >
                    Esta es una vista previa. El registro no está habilitado y
                    no se enviarán ni guardarán datos.
                </p>
                <Form
                    className={styles.form}
                    aria-describedby="registration-notice"
                >
                    <fieldset disabled>
                        <legend className={styles.legend}>
                            Campos de ejemplo
                        </legend>
                        <Input
                            identifier="name"
                            label="Nombre completo"
                            placeholder="Marina Solís"
                        />
                        <Input
                            identifier="email"
                            label="Correo electrónico"
                            type="email"
                            placeholder="marina@example.com"
                        />
                        <Input
                            identifier="password"
                            label="Contraseña"
                            type="password"
                            placeholder="••••••••"
                        />
                        <button
                            type="submit"
                            disabled
                        >
                            Crear cuenta
                        </button>
                    </fieldset>
                </Form>
                <p className={styles.existing}>
                    ¿Ya tienes cuenta? <Link to="/login">Iniciar sesión</Link>
                </p>
            </section>
        </main>
    );
}
