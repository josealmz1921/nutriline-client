import { Link } from 'react-router-dom';
import {
    LuArrowDown,
    LuArrowUpRight,
    LuCalendarDays,
    LuClipboardList,
    LuFolderHeart,
    LuMail,
    LuSprout
} from 'react-icons/lu';
import { demoEmail, homeQuestions } from './homeContent';
import styles from './HomePage.module.css';
import { useHomePage } from './useHomePage';

const workflow = [
    {
        icon: LuCalendarDays,
        category: 'Agenda',
        title: 'Agenda una cita',
        description:
            'Consulta tus horarios, distingue una valoración inicial de un seguimiento y revisa el estado de cada cita.',
        image: 'agenda',
        alt: 'Listado de citas de demostración con fecha, paciente y estado'
    },
    {
        icon: LuFolderHeart,
        category: 'Pacientes',
        title: 'Abre el expediente',
        description:
            'Encuentra al paciente en el directorio y recupera sus antecedentes y consultas previas antes de atenderlo.',
        image: 'expediente',
        alt: 'Expediente de una paciente ficticia con sus datos y acceso a una nueva consulta'
    },
    {
        icon: LuClipboardList,
        category: 'Consultas',
        title: 'Registra el seguimiento',
        description:
            'Documenta la valoración nutricional y vuelve a las mediciones registradas para retomar el seguimiento.',
        image: 'seguimiento',
        alt: 'Detalle de una consulta de demostración con el motivo y las mediciones registradas'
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
                        <a href="#recorrido">Recorrido</a>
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
                                Para profesionales de la nutrición
                            </p>
                            <h1 id="home-title">
                                Gestiona tus consultas de nutrición{' '}
                                <em>en un solo lugar.</em>
                            </h1>
                            <p className={styles.lead}>
                                Agenda citas, consulta expedientes y registra el
                                seguimiento de tus pacientes sin repartir la
                                información entre distintas herramientas.
                            </p>
                            <div className={styles.actions}>
                                <a
                                    className={styles.primaryAction}
                                    href="#recorrido"
                                >
                                    Ver recorrido{' '}
                                    <LuArrowDown aria-hidden="true" />
                                </a>
                                <Link
                                    className={styles.secondaryAction}
                                    to="/registro"
                                    reloadDocument
                                >
                                    Crear cuenta{' '}
                                    <LuArrowUpRight aria-hidden="true" />
                                </Link>
                            </div>
                            <p className={styles.demoNote}>
                                Registro en vista previa: no se crean cuentas
                                todavía.
                            </p>
                        </div>
                        <figure className={styles.preview}>
                            <div className={styles.window}>
                                <div className={styles.windowBar}>
                                    <span
                                        className={styles.windowDots}
                                        aria-hidden="true"
                                    >
                                        <i />
                                        <i />
                                        <i />
                                    </span>
                                    <span>Espacio clínico</span>
                                </div>
                                <picture>
                                    <source
                                        media="(max-width: 639px)"
                                        srcSet="/nutri-demo/inicio-movil.webp"
                                        width="768"
                                        height="720"
                                    />
                                    <img
                                        src="/nutri-demo/inicio.webp"
                                        width="1360"
                                        height="880"
                                        alt="Inicio del dashboard de nutri.io con navegación clínica, acceso inmediato y resumen de pacientes y consultas"
                                        fetchPriority="high"
                                    />
                                </picture>
                            </div>
                            <figcaption>
                                Captura del dashboard · Datos ficticios
                            </figcaption>
                        </figure>
                    </div>
                </section>

                <section
                    className={styles.workflow}
                    id="recorrido"
                    aria-labelledby="features-title"
                >
                    <div className={styles.section}>
                        <div className={styles.sectionHeading}>
                            <p className={styles.eyebrow}>
                                El flujo de trabajo
                            </p>
                            <h2 id="features-title">
                                De la cita al seguimiento
                            </h2>
                            <p>
                                Tres momentos de una consulta, con pantallas de
                                nutri.io y datos de demostración.
                            </p>
                        </div>
                        <ol className={styles.steps}>
                            {workflow.map(
                                (
                                    {
                                        icon: Icon,
                                        category,
                                        title,
                                        description,
                                        image,
                                        alt
                                    },
                                    index
                                ) => (
                                    <li
                                        key={image}
                                        className={styles.step}
                                    >
                                        <div className={styles.stepCopy}>
                                            <p className={styles.stepLabel}>
                                                <span aria-hidden="true">
                                                    0{index + 1}
                                                </span>
                                                <Icon aria-hidden="true" />{' '}
                                                {category}
                                            </p>
                                            <h3>{title}</h3>
                                            <p>{description}</p>
                                        </div>
                                        <img
                                            className={styles.stepImage}
                                            src={`/nutri-demo/${image}.webp`}
                                            width="804"
                                            height="540"
                                            alt={alt}
                                            loading="lazy"
                                            decoding="async"
                                        />
                                    </li>
                                )
                            )}
                        </ol>
                    </div>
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
                                Diseñado para el día a día del consultorio
                            </h2>
                        </div>
                        <p>
                            nutri.io está dirigido a profesionales
                            independientes y consultorios pequeños. El proyecto
                            distingue una cita programada de una consulta
                            realizada y vincula cada valoración con su
                            expediente. Así puedes retomar el seguimiento sin
                            reconstruir el historial.
                        </p>
                    </div>
                </section>

                <section
                    className={`${styles.section} ${styles.faq}`}
                    aria-labelledby="questions-title"
                >
                    <div>
                        <p className={styles.eyebrow}>Antes de empezar</p>
                        <h2 id="questions-title">Preguntas frecuentes</h2>
                    </div>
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
