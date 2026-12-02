import { createBrowserRouter, Navigate } from 'react-router';
import { AppShell } from '@/components/layout/AppShell';
import { LoginPage } from '@/features/auth/LoginPage';
import { RegisterHospitalPage } from '@/features/auth/RegisterHospitalPage';
import { RegisterPatientPage } from '@/features/auth/RegisterPatientPage';
import { RedirectIfAuthenticated, RequireAuth } from '@/features/auth/RequireAuth';
import { AppointmentsPage } from '@/features/appointments/AppointmentsPage';
import { MessagesPage } from '@/features/chat/MessagesPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { PatientDetailPage } from '@/features/patients/PatientDetailPage';
import { PatientsPage } from '@/features/patients/PatientsPage';
import { PrescriptionsPage } from '@/features/records/PrescriptionsPage';
import { RecordsPage } from '@/features/records/RecordsPage';
import { LandingPage } from '@/pages/LandingPage';
import { NotFoundPage } from '@/pages/NotFoundPage';

export const router = createBrowserRouter([
  { path: '/', element: <LandingPage /> },
  {
    element: <RedirectIfAuthenticated />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/register/patient', element: <RegisterPatientPage /> },
      { path: '/register/hospital', element: <RegisterHospitalPage /> },
    ],
  },
  {
    path: '/app',
    element: <RequireAuth />,
    children: [
      {
        element: <AppShell />,
        children: [
          { index: true, element: <Navigate to="dashboard" replace /> },
          { path: 'dashboard', element: <DashboardPage /> },
          { path: 'appointments', element: <AppointmentsPage /> },
          { path: 'messages', element: <MessagesPage /> },
          { path: 'messages/:conversationId', element: <MessagesPage /> },
          {
            element: <RequireAuth role="PATIENT" />,
            children: [
              { path: 'records', element: <RecordsPage /> },
              { path: 'prescriptions', element: <PrescriptionsPage /> },
            ],
          },
          {
            element: <RequireAuth role="HOSPITAL" />,
            children: [
              { path: 'patients', element: <PatientsPage /> },
              { path: 'patients/:patientId', element: <PatientDetailPage /> },
            ],
          },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
]);
