import { useState } from 'react';
import PhysioSidebar from '../components/PhysioSidebar';
import MyPatients from './MyPatients';
import PatientDetails from './PatientDetails';
import PhysioDashboard from './physiodashboard';
import PhysioAssessment from './Physioassessment';
import PhysioReport from './physioreport';
import PhysiotherapistProfile from './physiotherapistprofile';

function PhysioPage() {
  const [activePage, setActivePage] = useState('Dashboard Overview');
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [selectedAssessmentId, setSelectedAssessmentId] = useState(null);

  return (
    <div className="min-h-screen bg-[#f4f7fc] text-slate-800 md:flex">
      <PhysioSidebar activePage={activePage} setActivePage={setActivePage} />
      <main className="min-w-0 flex-1 p-5 md:p-8 lg:p-10">
        <div className="mx-auto max-w-7xl">
          {activePage === 'Dashboard Overview' && <PhysioDashboard />}
          {activePage === 'My Patients' && (
            <MyPatients onViewDetails={(patient) => { setSelectedPatient(patient); setActivePage('Patient Details'); }} />
          )}
          {activePage === 'Patient Details' && (
            <PatientDetails patient={selectedPatient}
              onViewAssessment={(id) => { setSelectedAssessmentId(id); setActivePage('Assessment Analysis'); }} />
          )}
          {activePage === 'Assessment Analysis' && <PhysioAssessment assessmentId={selectedAssessmentId} />}
          {activePage === 'Professional Reports' && (
            <PhysioReport onViewAssessment={(id) => { setSelectedAssessmentId(id); setActivePage('Assessment Analysis'); }} />
          )}
          {activePage === 'My Profile' && <PhysiotherapistProfile />}
        </div>
      </main>
    </div>
  );
}
export default PhysioPage;
