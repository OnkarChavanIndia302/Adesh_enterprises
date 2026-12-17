import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { ClientLayout } from './components/ClientLayout';
import { HomePage } from './pages/client/HomePage';
import { AboutPage } from './pages/client/AboutPage';
import { ServicesPage } from './pages/client/ServicesPage';
import { LabourServicesPage } from './pages/client/LabourServicesPage';
import { WholeBuildingPage } from './pages/client/WholeBuildingPage';
import { ContractWorkPage } from './pages/client/ContractWorkPage';
import { SpecializedServicePage } from './pages/client/SpecializedServicePage';
import { ProjectsGalleryPage } from './pages/client/ProjectsGalleryPage';
import { ProjectDetailsPage } from './pages/client/ProjectDetailsPage';
import { ContactPage } from './pages/client/ContactPage';
import { CustomerQuotationPage } from './pages/client/CustomerQuotationPage';
import { OwnerLoginPage } from './pages/owner/OwnerLoginPage';
import { OwnerDashboardPage } from './pages/owner/OwnerDashboardPage';
import EditProjectPage from './pages/owner/EditProjectPage';

const ProtectedOwnerRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token } = useApp();
  if (!token) {
    return <Navigate to="/owner/login" replace />;
  }
  return <>{children}</>;
};

export const App: React.FC = () => {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Client Website */}
          <Route element={<ClientLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/services/labour" element={<LabourServicesPage />} />
            <Route path="/services/building-construction" element={<WholeBuildingPage />} />
            <Route path="/services/contract-work" element={<ContractWorkPage />} />
            <Route path="/services/painting" element={<SpecializedServicePage category="Home Painting" />} />
            <Route path="/services/light-fitting" element={<SpecializedServicePage category="Light Fitting" />} />
            <Route path="/services/cctv" element={<SpecializedServicePage category="CCTV Camera Installation" />} />
            <Route path="/services/renovation" element={<SpecializedServicePage category="Home Renovation" />} />
            <Route path="/projects" element={<ProjectsGalleryPage />} />
            <Route path="/projects/:id" element={<ProjectDetailsPage />} />
            <Route path="/quotation-lookup" element={<CustomerQuotationPage />} />
            <Route path="/contact" element={<ContactPage />} />
          </Route>

          {/* Owner / Admin Portal (No public signup) */}
          <Route path="/owner/login" element={<OwnerLoginPage />} />
          <Route
            path="/owner/dashboard"
element={
              <ProtectedOwnerRoute>
                <OwnerDashboardPage />
              </ProtectedOwnerRoute>
            }
          />

          <Route
            path="/owner/projects/:id/edit"
            element={
              <ProtectedOwnerRoute>
                <EditProjectPage />
              </ProtectedOwnerRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
};

export default App;
