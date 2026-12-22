import Login from '../Login';
import HomePage from '../HomePage';
import RegistrationPreview from '../RegistrationPreview';
import WorkspaceHome from '../WorkspaceHome';
import WorkspaceLayout from '../WorkspaceLayout';
import Patients from '../Patients';
import PatientRegistration from '../PatientRegistration';
import PatientRecord from '../PatientRecord';
import PatientEditing from '../PatientEditing';
import ConsultationRegistration from '../ConsultationRegistration';
import Consultations from '../Consultations';
import ConsultationRecord from '../ConsultationRecord';
import Agenda from '../Agenda';
import NotFound from '../NotFound';
import { Navigate, Route, Routes } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '../../api/queryClient';
import { isApiMode } from '../../api/config';
import AuthGate from '../AuthGate';
import ApiPatients from '../ApiPatients';
import ApiPatientRecord from '../ApiPatientRecord';
import ApiConsultationDetail from '../ApiConsultationDetail';
import ApiConsultations from '../ApiConsultations';
import ApiPatientForm from '../ApiPatientForm';
import ApiPatientEditing from '../ApiPatientEditing';
import ApiConsultationRegistration from '../ApiConsultationRegistration';
import ApiAgenda from '../ApiAgenda';
import PasswordSecurity from '../PasswordSecurity';
import ApiWorkspaceHome from '../ApiWorkspaceHome';
import AdminWorkspace from '../AdminWorkspace';
import AdminOverview from '../AdminOverview';
import AdminUsers from '../AdminUsers';
import AdminUserDetail from '../AdminUserDetail';
import AdminAudit from '../AdminAudit';
import SupportDesk from '../SupportDesk';
import ApiNotice from '../ApiNotice';

export default function Application() {
    const api = isApiMode();
    return (
        <QueryClientProvider client={queryClient}>
            <Routes>
                <Route
                    path="/"
                    element={<HomePage />}
                />
                <Route
                    path="/registro"
                    element={<RegistrationPreview />}
                />
                <Route
                    path="/login"
                    element={<Login />}
                />
                <Route
                    path="/recuperar-contrasena"
                    element={
                        <PasswordSecurity
                            key="forgot"
                            mode="forgot"
                        />
                    }
                />
                <Route
                    path="/restablecer-contrasena"
                    element={
                        <PasswordSecurity
                            key="reset"
                            mode="reset"
                        />
                    }
                />
                <Route
                    path="/seguridad"
                    element={
                        <AuthGate clinical={false}>
                            <PasswordSecurity
                                key="change"
                                mode="change"
                            />
                        </AuthGate>
                    }
                />
                <Route
                    path="/dashboard"
                    element={
                        <AuthGate>
                            <WorkspaceLayout />
                        </AuthGate>
                    }
                >
                    <Route
                        path="soporte"
                        element={
                            api ? (
                                <SupportDesk />
                            ) : (
                                <ApiNotice
                                    title="Soporte disponible en modo API"
                                    message="Los tickets requieren una cuenta autenticada; no se crean reportes de demostración."
                                />
                            )
                        }
                    />
                    <Route
                        index
                        element={
                            <Navigate
                                to="inicio"
                                replace
                            />
                        }
                    />
                    <Route
                        path="inicio"
                        element={api ? <ApiWorkspaceHome /> : <WorkspaceHome />}
                    />
                    <Route
                        path="agenda"
                        element={api ? <ApiAgenda /> : <Agenda />}
                    />
                    <Route
                        path="consultas"
                        element={api ? <ApiConsultations /> : <Consultations />}
                    />
                    <Route
                        path="consultas/:consultationId"
                        element={
                            api ? (
                                <ApiConsultationDetail />
                            ) : (
                                <ConsultationRecord />
                            )
                        }
                    />
                    <Route
                        path="pacientes"
                        element={api ? <ApiPatients /> : <Patients />}
                    />
                    <Route
                        path="pacientes/nuevo"
                        element={
                            api ? <ApiPatientForm /> : <PatientRegistration />
                        }
                    />
                    <Route
                        path="pacientes/:patientId"
                        element={api ? <ApiPatientRecord /> : <PatientRecord />}
                    />
                    <Route
                        path="pacientes/:patientId/editar"
                        element={
                            api ? <ApiPatientEditing /> : <PatientEditing />
                        }
                    />
                    <Route
                        path="pacientes/:patientId/consultas/nueva"
                        element={
                            api ? (
                                <ApiConsultationRegistration />
                            ) : (
                                <ConsultationRegistration />
                            )
                        }
                    />
                </Route>
                <Route
                    path="/admin"
                    element={
                        <AuthGate
                            clinical={false}
                            admin
                        >
                            <AdminWorkspace />
                        </AuthGate>
                    }
                >
                    <Route
                        index
                        element={<AdminOverview />}
                    />
                    <Route
                        path="usuarios"
                        element={<AdminUsers />}
                    />
                    <Route
                        path="usuarios/:id"
                        element={<AdminUserDetail />}
                    />
                    <Route
                        path="soporte"
                        element={<SupportDesk admin />}
                    />
                    <Route
                        path="bitacora"
                        element={<AdminAudit />}
                    />
                </Route>
                <Route
                    path="*"
                    element={<NotFound />}
                />
            </Routes>
        </QueryClientProvider>
    );
}
