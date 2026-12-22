import { Link } from 'react-router-dom';
import {
    LuArrowDown,
    LuArrowRight,
    LuCalendarDays,
    LuClipboardList,
    LuFolderHeart,
    LuMail,
    LuSprout
} from 'react-icons/lu';
import { demoEmail, homeQuestions } from './homeContent';
import styles from './HomePage.module.css';
import { useHomePage } from './useHomePage';

const features = [
    {
        icon: LuCalendarDays,
        title: 'Agenda de citas',
        description:
            'Organiza tus citas, revisa lo que tienes programado y abre la consulta correspondiente desde la agenda.'
    },
    {
        icon: LuFolderHeart,
        title: 'Expedientes de pacientes',
        description:
            'Reúne los datos del paciente y su historial de atención para preparar cada cita con contexto.'
    },
    {
        icon: LuClipboardList,
        title: 'Consultas y seguimiento',
        description:
            'Registra tus valoraciones nutricionales y vuelve a las consultas previas para revisar la evolución del paciente.'
    }
];

export default function HomePage() {
    useHomePage();

    return (
        <div className={styles.page}>
            <a
                className={styles.skipLink}
                href="#contenido"
            >
                Saltar al contenido
            </a>
            <header className={styles.header}>
                <div className={styles.headerInner}>
                    <Link
                        className={styles.brand}
                        to="/"
                        aria-label="nutri.io, inicio"
                    >
                        <span className={styles.brandIcon}>
                            <LuSprout aria-hidden="true" />
                        </span>
                        nutri<span>.io</span>
                    </Link>
                    <nav
                        className={styles.navigation}
                        aria-label="Navegación principal"
                    >
                        <a href="#funciones">Funciones</a>
                        <a href="#sobre-nutri">Sobre nutri.io</a>
                        <a href="#contacto">Contacto</a>
                    </nav>
                    <Link
                        className={styles.login}
                        to="/login"
                        reloadDocument
                    >
                        Iniciar sesión
                    </Link>
                </div>
            </header>

            <main id="contenido">
                <section
                    className={styles.hero}
                    aria-labelledby="home-title"
                >
                    <div className={styles.heroInner}>
                        <div>
                            <p className={styles.eyebrow}>
                                Gestión de consultas de nutrición
                            </p>
                            <h1 id="home-title">
                                Tu consulta nutricional,{' '}
                                <span>en un solo lugar.</span>
                            </h1>
                            <p className={styles.lead}>
                                nutri.io ayuda a profesionales de la nutrición a
                                organizar citas, expedientes y consultas de
                                seguimiento sin repartir la información entre
                                distintas herramientas.
                            </p>
                            <div className={styles.actions}>
                                <Link
                                    className={styles.primaryAction}
                                    to="/registro"
                                    reloadDocument
                                >
                                    Crear cuenta{' '}
                                    <LuArrowRight aria-hidden="true" />
                                </Link>
                                <a
                                    className={styles.secondaryAction}
                                    href="#funciones"
                                >
                                    Conocer las funciones{' '}
                                    <LuArrowDown aria-hidden="true" />
                                </a>
                            </div>
                            <p className={styles.demoNote}>
                                Registro en vista previa: no se crean cuentas
                                todavía.
                            </p>
                        </div>
                        <figure className={styles.preview}>
                            <div className={styles.previewHeader}>
                                <span className={styles.brandIcon}>
                                    <LuCalendarDays aria-hidden="true" />
                                </span>
                                <div>
                                    <p>Vista de ejemplo</p>
                                    <strong>Agenda de consulta</strong>
                                </div>
                            </div>
                            <ul>
                                <li>
                                    <span>09:00</span>
                                    <div>
                                        <strong>Marina Solís</strong>
                                        <p>Valoración inicial</p>
                                    </div>
                                </li>
                                <li>
                                    <span>11:30</span>
                                    <div>
                                        <strong>Álex Rivera</strong>
                                        <p>Consulta de seguimiento</p>
                                    </div>
                                </li>
                            </ul>
                            <figcaption>
                                Ilustración del flujo de trabajo · Datos
                                ficticios
                            </figcaption>
                        </figure>
                    </div>
                </section>

                <section
                    className={styles.section}
                    id="funciones"
                    aria-labelledby="features-title"
                >
                    <p className={styles.eyebrow}>Funciones principales</p>
                    <h2 id="features-title">De la cita al seguimiento</h2>
                    <ul className={styles.features}>
                        {features.map(({ icon: Icon, title, description }) => (
                            <li key={title}>
                                <span className={styles.brandIcon}>
                                    <Icon aria-hidden="true" />
                                </span>
                                <h3>{title}</h3>
                                <p>{description}</p>
                            </li>
                        ))}
                    </ul>
                </section>

                <section
                    className={styles.about}
                    id="sobre-nutri"
                    aria-labelledby="about-title"
                >
                    <div className={styles.aboutInner}>
                        <div>
                            <p className={styles.eyebrow}>Sobre el proyecto</p>
                            <h2 id="about-title">
                                Hecho para quienes atienden consultas de
                                nutrición
                            </h2>
                        </div>
                        <p>
                            nutri.io está pensado para profesionales
                            independientes y consultorios pequeños. Su objetivo
                            es que puedas preparar una cita, registrar una
                            valoración y retomar el seguimiento sin tener que
                            reconstruir el historial del paciente cada vez.
                        </p>
                    </div>
                </section>

                <section
                    className={styles.section}
                    aria-labelledby="questions-title"
                >
                    <p className={styles.eyebrow}>Antes de empezar</p>
                    <h2 id="questions-title">Preguntas frecuentes</h2>
                    <dl className={styles.questions}>
                        {homeQuestions.map(({ question, answer }) => (
                            <div key={question}>
                                <dt>{question}</dt>
                                <dd>{answer}</dd>
                            </div>
                        ))}
                    </dl>
                </section>
            </main>

            <footer
                className={styles.footer}
                id="contacto"
                aria-labelledby="contact-title"
            >
                <div className={styles.footerInner}>
                    <div>
                        <p className={styles.eyebrow}>Contacto</p>
                        <h2 id="contact-title">
                            ¿Tienes preguntas sobre nutri.io?
                        </h2>
                        <p>
                            El correo es ilustrativo y no recibe mensajes. No
                            envíes datos de pacientes.
                        </p>
                    </div>
                    <span className={styles.demoEmail}>
                        <LuMail aria-hidden="true" /> {demoEmail}
                    </span>
                </div>
            </footer>
        </div>
    );
}
